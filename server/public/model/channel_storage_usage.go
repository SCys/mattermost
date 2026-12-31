// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package model

import "strings"

const (
	FileCategoryVideo    = "video"
	FileCategoryAudio    = "audio"
	FileCategoryImage    = "image"
	FileCategoryDocument = "document"
	FileCategoryArchive  = "archive"
	FileCategoryOther    = "other"
)

var AllFileCategories = []string{
	FileCategoryVideo,
	FileCategoryAudio,
	FileCategoryImage,
	FileCategoryDocument,
	FileCategoryArchive,
	FileCategoryOther,
}

type StorageCategoryUsage struct {
	Category  string `json:"category"`
	Bytes     int64  `json:"bytes"`
	FileCount int64  `json:"file_count"`
}

type ChannelStorageUsage struct {
	ChannelId  string                 `json:"channel_id"`
	TotalBytes int64                  `json:"total_bytes"`
	TotalFiles int64                  `json:"total_files"`
	ByCategory []StorageCategoryUsage `json:"by_category"`
}

type ChannelStorageUsageWithInfo struct {
	ChannelId          string                 `json:"channel_id"`
	ChannelName        string                 `json:"channel_name"`
	ChannelDisplayName string                 `json:"channel_display_name"`
	ChannelType        ChannelType            `json:"channel_type"`
	ChannelDeleteAt    int64                  `json:"channel_delete_at"`
	TeamId             string                 `json:"team_id"`
	TeamName           string                 `json:"team_name"`
	TeamDisplayName    string                 `json:"team_display_name"`
	TotalBytes         int64                  `json:"total_bytes"`
	TotalFiles         int64                  `json:"total_files"`
	ByCategory         []StorageCategoryUsage `json:"by_category"`
}

type ChannelStorageUsageRanking struct {
	Channels   []*ChannelStorageUsageWithInfo `json:"channels"`
	TotalCount int64                          `json:"total_count"`
}

var (
	videoExtensions = map[string]struct{}{
		"mp4": {}, "mov": {}, "avi": {}, "mkv": {}, "webm": {}, "wmv": {},
		"flv": {}, "m4v": {}, "mpg": {}, "mpeg": {}, "ogv": {}, "3gp": {},
	}
	audioExtensions = map[string]struct{}{
		"mp3": {}, "wav": {}, "ogg": {}, "flac": {}, "aac": {}, "m4a": {},
		"wma": {}, "opus": {},
	}
	imageExtensions = map[string]struct{}{
		"png": {}, "jpg": {}, "jpeg": {}, "gif": {}, "webp": {}, "bmp": {},
		"svg": {}, "ico": {}, "tiff": {}, "tif": {}, "heic": {}, "heif": {}, "avif": {},
	}
	archiveExtensions = map[string]struct{}{
		"zip": {}, "tar": {}, "gz": {}, "tgz": {}, "7z": {}, "rar": {},
		"bz2": {}, "xz": {},
	}
	documentExtensions = map[string]struct{}{
		"pdf": {}, "doc": {}, "docx": {}, "xls": {}, "xlsx": {}, "ppt": {},
		"pptx": {}, "txt": {}, "md": {}, "csv": {}, "rtf": {}, "odt": {},
		"ods": {}, "odp": {},
	}
	archiveMimeTypes = map[string]struct{}{
		"application/zip":              {},
		"application/x-zip-compressed": {},
		"application/x-tar":            {},
		"application/gzip":             {},
		"application/x-gzip":           {},
		"application/x-7z-compressed":  {},
		"application/x-rar-compressed": {},
		"application/vnd.rar":          {},
		"application/x-bzip2":          {},
		"application/x-xz":             {},
	}
)

// ClassifyFileCategory groups a file into one of the canonical storage usage
// categories based on its MIME type and extension.
func ClassifyFileCategory(mimeType, extension string) string {
	mime := strings.ToLower(strings.TrimSpace(mimeType))
	if idx := strings.IndexByte(mime, ';'); idx >= 0 {
		mime = strings.TrimSpace(mime[:idx])
	}
	ext := strings.TrimPrefix(strings.ToLower(strings.TrimSpace(extension)), ".")

	if strings.HasPrefix(mime, "video/") {
		return FileCategoryVideo
	}
	if _, ok := videoExtensions[ext]; ok {
		return FileCategoryVideo
	}

	if strings.HasPrefix(mime, "audio/") {
		return FileCategoryAudio
	}
	if _, ok := audioExtensions[ext]; ok {
		return FileCategoryAudio
	}

	if strings.HasPrefix(mime, "image/") {
		return FileCategoryImage
	}
	if _, ok := imageExtensions[ext]; ok {
		return FileCategoryImage
	}

	if _, ok := archiveMimeTypes[mime]; ok {
		return FileCategoryArchive
	}
	if _, ok := archiveExtensions[ext]; ok {
		return FileCategoryArchive
	}

	if mime == "application/pdf" ||
		strings.HasPrefix(mime, "text/") ||
		mime == "application/msword" ||
		mime == "application/rtf" ||
		strings.HasPrefix(mime, "application/vnd.ms-") ||
		strings.HasPrefix(mime, "application/vnd.openxmlformats-officedocument.") ||
		strings.HasPrefix(mime, "application/vnd.oasis.opendocument.") {
		return FileCategoryDocument
	}
	if _, ok := documentExtensions[ext]; ok {
		return FileCategoryDocument
	}

	return FileCategoryOther
}

// NewEmptyChannelStorageUsage initializes a ChannelStorageUsage with zeroed
// entries for all canonical file categories.
func NewEmptyChannelStorageUsage(channelID string) *ChannelStorageUsage {
	categories := make([]StorageCategoryUsage, len(AllFileCategories))
	for i, cat := range AllFileCategories {
		categories[i] = StorageCategoryUsage{Category: cat}
	}
	return &ChannelStorageUsage{
		ChannelId:  channelID,
		ByCategory: categories,
	}
}
