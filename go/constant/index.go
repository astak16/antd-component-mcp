package constant

import (
	"os"
	"path/filepath"
)

func FindProjectRoot() string {
	cwd, err := os.Getwd()
	if err != nil {
		return ""
	}

	for {
		if _, err := os.Stat(filepath.Join(cwd, "go.mod")); err == nil {
			return cwd
		}
		parent := filepath.Dir(cwd)
		if parent == cwd {
			break
		}
		cwd = parent
	}
	return ""
}

var ROOT_DIR = FindProjectRoot()
var EXTRACTED_DATA_DIR = filepath.Join(ROOT_DIR, "componentData")
var DOC_CLEANUP_EMPTY_LINE_PATTERN = `\n+`
var EXTRACTED_COMPONENTS_LIST_PATH = filepath.Join(EXTRACTED_DATA_DIR, "components-index.json")
var EXTRACTED_METADATA_PATH = filepath.Join(EXTRACTED_DATA_DIR, "metadata.json")
var EXTRACTED_COMPONENTS_DATA_PATH = filepath.Join(EXTRACTED_DATA_DIR, "components")
var DOC_FILE_NAME = "docs.md"
