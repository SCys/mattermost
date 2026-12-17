// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package api4

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"

	"github.com/mattermost/mattermost/server/public/model"
)

func TestShouldProxyOriginal(t *testing.T) {
	baseInfo := &model.FileInfo{
		Id:       "file123",
		Path:     "20261218/teams/t1/channels/c1/users/u1/file123/photo.jpg",
		Size:     256 * 1024,
		MimeType: "image/jpeg",
	}

	tests := []struct {
		name          string
		mimeType      string
		size          int64
		accept        string
		rangeHeader   string
		forceDownload bool
		want          bool
	}{
		{
			name:     "large jpeg with webp accept",
			mimeType: "image/jpeg",
			size:     256 * 1024,
			accept:   "image/avif,image/webp,*/*",
			want:     true,
		},
		{
			name:     "large png with avif accept",
			mimeType: "image/png",
			size:     512 * 1024,
			accept:   "image/avif,*/*",
			want:     true,
		},
		{
			name:     "small jpeg below threshold",
			mimeType: "image/jpeg",
			size:     64 * 1024,
			accept:   "image/webp",
			want:     false,
		},
		{
			name:          "force download skips imagor",
			mimeType:      "image/jpeg",
			size:          256 * 1024,
			accept:        "image/webp",
			forceDownload: true,
			want:          false,
		},
		{
			name:        "range request skips imagor",
			mimeType:    "image/jpeg",
			size:        256 * 1024,
			accept:      "image/webp",
			rangeHeader: "bytes=0-1023",
			want:        false,
		},
		{
			name:     "large gif with webp accept proxies for animated webp",
			mimeType: "image/gif",
			size:     512 * 1024,
			accept:   "image/avif,image/webp,*/*",
			want:     true,
		},
		{
			name:     "large gif without webp accept skips imagor",
			mimeType: "image/gif",
			size:     512 * 1024,
			accept:   "image/avif,*/*",
			want:     false,
		},
		{
			name:     "svg skips imagor",
			mimeType: "image/svg+xml",
			size:     256 * 1024,
			accept:   "image/webp",
			want:     false,
		},
		{
			name:     "existing webp skips imagor full",
			mimeType: "image/webp",
			size:     256 * 1024,
			accept:   "image/webp",
			want:     false,
		},
		{
			name:     "non-image skips imagor",
			mimeType: "application/pdf",
			size:     256 * 1024,
			accept:   "image/webp",
			want:     false,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			info := *baseInfo
			info.MimeType = tc.mimeType
			info.Size = tc.size

			req := httptest.NewRequest(http.MethodGet, "/api/v4/files/file123", nil)
			if tc.accept != "" {
				req.Header.Set("Accept", tc.accept)
			}
			if tc.rangeHeader != "" {
				req.Header.Set("Range", tc.rangeHeader)
			}

			assert.Equal(t, tc.want, shouldProxyOriginal(req, &info, tc.forceDownload))
		})
	}
}

func TestBuildImagorURL(t *testing.T) {
	jpgInfo := &model.FileInfo{
		Path:     "/20261218/photo.jpg",
		MimeType: "image/jpeg",
	}
	gifInfo := &model.FileInfo{
		Path:     "20261218/anim.gif",
		MimeType: "image/gif",
	}

	assert.Equal(t,
		"http://imagor:8000/unsafe/fit-in/400x400/filters:quality(75)/mattermost/20261218/photo.jpg",
		buildImagorURL("http://imagor:8000", "mattermost", jpgInfo, "thumbnail"),
	)
	assert.Equal(t,
		"http://imagor:8000/unsafe/fit-in/1600x1600/filters:quality(80)/mattermost/20261218/photo.jpg",
		buildImagorURL("http://imagor:8000", "mattermost", jpgInfo, "preview"),
	)
	assert.Equal(t,
		"http://imagor:8000/unsafe/filters:quality(82)/mattermost/20261218/photo.jpg",
		buildImagorURL("http://imagor:8000", "mattermost", jpgInfo, "full"),
	)
	assert.Equal(t,
		"http://imagor:8000/unsafe/filters:format(webp):quality(75)/mattermost/20261218/anim.gif",
		buildImagorURL("http://imagor:8000", "mattermost", gifInfo, "full"),
	)
}

func TestImagorCachingHelpers(t *testing.T) {
	jpgInfo := &model.FileInfo{MimeType: "image/jpeg"}
	gifInfo := &model.FileInfo{MimeType: "image/gif"}

	reqAvifWebp := httptest.NewRequest(http.MethodGet, "/", nil)
	reqAvifWebp.Header.Set("Accept", "image/avif,image/webp,*/*")
	assert.Equal(t, "avif", acceptFormatBucket(reqAvifWebp, jpgInfo))
	assert.Equal(t, "webp", acceptFormatBucket(reqAvifWebp, gifInfo))

	reqWebp := httptest.NewRequest(http.MethodGet, "/", nil)
	reqWebp.Header.Set("Accept", "image/webp,*/*")
	assert.Equal(t, "webp", acceptFormatBucket(reqWebp, jpgInfo))

	reqOrig := httptest.NewRequest(http.MethodGet, "/", nil)
	reqOrig.Header.Set("Accept", "image/png,*/*")
	assert.Equal(t, "orig", acceptFormatBucket(reqOrig, jpgInfo))

	etag := `"file123-preview-avif"`
	assert.True(t, ifNoneMatchMatches(etag, etag))
	assert.True(t, ifNoneMatchMatches(`W/`+etag, etag))
	assert.True(t, ifNoneMatchMatches(`"other", `+etag, etag))
	assert.True(t, ifNoneMatchMatches(`*`, etag))
	assert.False(t, ifNoneMatchMatches(`"other"`, etag))
	assert.False(t, ifNoneMatchMatches("", etag))
}
