use askpc_core::FolderConfig;
use askpc_index::SearchIndex;
use std::fs;
use std::path::PathBuf;
use std::time::Instant;

fn test_root(name: &str) -> PathBuf {
    let root = std::env::temp_dir().join(format!("askpc-break-{name}"));
    let _ = fs::remove_dir_all(&root);
    fs::create_dir_all(root.join("files")).unwrap();
    root
}

fn folder(root: &PathBuf) -> Vec<FolderConfig> {
    vec![FolderConfig {
        path: root.join("files").to_string_lossy().into_owned(),
        enabled: true,
    }]
}

#[test]
fn huge_folder_indexes_and_searches() {
    let root = test_root("huge");
    for number in 0..2000 {
        fs::write(
            root.join(format!("files/note-{number}.txt")),
            format!("ordinary note {number}\ncommon words here\n"),
        )
        .unwrap();
    }
    fs::write(root.join("files/needle.txt"), "rare zebra invoice marker\n").unwrap();

    let index = SearchIndex::open_or_create(&root.join("index")).unwrap();
    let started = Instant::now();
    let stats = index.index_folders_with_speed(&folder(&root), "fast").unwrap();
    assert_eq!(stats.files_indexed, 2001);
    assert!(started.elapsed().as_secs() < 60);

    let started = Instant::now();
    let hits = index.search("zebra invoice marker", None, 10).unwrap();
    assert_eq!(hits.len(), 1);
    assert!(started.elapsed().as_secs() < 5);
    let _ = fs::remove_dir_all(root);
}

#[test]
fn corrupted_and_binary_files_are_skipped() {
    let root = test_root("corrupt");
    fs::write(root.join("files/good.txt"), "invoice total price\n").unwrap();
    fs::write(root.join("files/broken.docx"), b"not a zip file").unwrap();
    fs::write(root.join("files/broken.pdf"), b"not a pdf file").unwrap();
    fs::write(root.join("files/binary.txt"), [0_u8, 1, 2, 3]).unwrap();

    let index = SearchIndex::open_or_create(&root.join("index")).unwrap();
    let stats = index.index_folders(&folder(&root)).unwrap();
    assert_eq!(stats.files_indexed, 1);
    assert_eq!(stats.files_skipped, 3);
    assert_eq!(index.search("invoice", None, 10).unwrap().len(), 1);
    let _ = fs::remove_dir_all(root);
}

#[test]
fn urdu_names_duplicates_and_deleted_files() {
    let root = test_root("urdu");
    fs::write(root.join("files/اردو نوٹس.txt"), "school fees receipt\n").unwrap();
    fs::write(root.join("files/copy-one.txt"), "duplicate budget note\n").unwrap();
    fs::write(root.join("files/copy-two.txt"), "duplicate budget note\n").unwrap();

    let index = SearchIndex::open_or_create(&root.join("index")).unwrap();
    index.index_folders(&folder(&root)).unwrap();
    assert_eq!(index.search("school fees", None, 10).unwrap().len(), 1);
    assert_eq!(index.search("duplicate budget", None, 10).unwrap().len(), 2);

    fs::remove_file(root.join("files/copy-one.txt")).unwrap();
    assert_eq!(index.search("duplicate budget", None, 10).unwrap().len(), 1);
    let _ = fs::remove_dir_all(root);
}

#[test]
fn broken_index_folder_recovers() {
    let root = test_root("broken-index");
    fs::write(root.join("files/good.txt"), "recovery invoice note\n").unwrap();
    let index_dir = root.join("index");
    fs::create_dir_all(&index_dir).unwrap();
    fs::write(index_dir.join("meta.json"), "this is not valid index data").unwrap();

    let index = SearchIndex::open_or_create(&index_dir).unwrap();
    index.index_folders(&folder(&root)).unwrap();
    assert_eq!(index.search("recovery invoice", None, 10).unwrap().len(), 1);
    let _ = fs::remove_dir_all(root);
}

#[test]
fn weird_queries_do_not_crash() {
    let root = test_root("queries");
    fs::write(root.join("files/good.txt"), "invoice total price\n").unwrap();
    let index = SearchIndex::open_or_create(&root.join("index")).unwrap();
    index.index_folders(&folder(&root)).unwrap();
    for query in ["", "!!!", "\"unclosed", "invoice AND (", "اردو"] {
        let _ = index.search(query, None, 10).unwrap();
    }
    let _ = fs::remove_dir_all(root);
}
