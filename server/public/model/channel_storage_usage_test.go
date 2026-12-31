// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package model

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestClassifyFileCategory(t *testing.T) {
	t.Parallel()

	testCases := []struct {
		name      string
		mimeType  string
		extension string
		expected  string
	}{
		{"video mime", "video/mp4", "", FileCategoryVideo},
		{"video mime uppercase with params", "VIDEO/WEBM; codecs=vp8", "bin", FileCategoryVideo},
		{"video extension", "", "mov", FileCategoryVideo},
		{"video extension with dot", "application/octet-stream", ".MKV", FileCategoryVideo},
		{"audio mime", "audio/mpeg", "", FileCategoryAudio},
		{"audio extension", "", "flac", FileCategoryAudio},
		{"audio extension opus", "application/ogg", "opus", FileCategoryAudio},
		{"image mime", "image/png", "", FileCategoryImage},
		{"image extension", "", ".jpeg", FileCategoryImage},
		{"image extension heic", "", "HEIC", FileCategoryImage},
		{"archive mime zip", "application/zip", "", FileCategoryArchive},
		{"archive mime gzip", "application/x-gzip", "", FileCategoryArchive},
		{"archive extension tar.gz style", "", "tgz", FileCategoryArchive},
		{"archive extension 7z", "application/octet-stream", ".7z", FileCategoryArchive},
		{"document mime pdf", "application/pdf", "", FileCategoryDocument},
		{"document mime text", "text/plain; charset=utf-8", "", FileCategoryDocument},
		{"document mime docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "", FileCategoryDocument},
		{"document mime ms-excel", "application/vnd.ms-excel", "", FileCategoryDocument},
		{"document mime odt", "application/vnd.oasis.opendocument.text", "", FileCategoryDocument},
		{"document extension md", "", "md", FileCategoryDocument},
		{"document extension csv", "", ".CSV", FileCategoryDocument},
		{"other unknown mime and ext", "application/octet-stream", "bin", FileCategoryOther},
		{"other empty", "", "", FileCategoryOther},
		{"other custom ext", "application/x-custom", "xyz", FileCategoryOther},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			assert.Equal(t, tc.expected, ClassifyFileCategory(tc.mimeType, tc.extension))
		})
	}
}
