package utils

import (
	"os"
)

func GetDirs(path string) ([]os.DirEntry, error) {
	var dirs []os.DirEntry

	entries, err := os.ReadDir(path)
	if err != nil {
		return nil, err
	}

	for _, entry := range entries {
		if entry.IsDir() {
			dirs = append(dirs, entry)
		}
	}

	return dirs, nil
}
