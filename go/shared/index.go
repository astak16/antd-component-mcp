package shared

import (
	"strings"
	"unicode"
)

func ToPascalCase(str string) string {
	words := strings.Split(str, "-")
	for i, word := range words {
		if len(word) > 0 {
			runes := []rune(word)
			runes[0] = unicode.ToUpper(runes[0])
			words[i] = string(runes)
		}
	}
	return strings.Join(words, "")
}
