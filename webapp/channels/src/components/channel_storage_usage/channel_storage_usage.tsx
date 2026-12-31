// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useState} from 'react';
import {FormattedMessage, defineMessages} from 'react-intl';

import {Button} from '@mattermost/compass-ui/components/button';
import type {ChannelStorageUsage, FileStorageCategory} from '@mattermost/types/channels';

import {Client4} from 'mattermost-redux/client';

import LoadingSpinner from 'components/widgets/loading/loading_spinner';

import {fileSizeToString} from 'utils/utils';

import './channel_storage_usage.scss';

export const FILE_STORAGE_CATEGORIES: FileStorageCategory[] = [
    'video',
    'audio',
    'image',
    'document',
    'archive',
    'other',
];

export const categoryLabels = defineMessages({
    video: {
        id: 'channel_storage_usage.category.video',
        defaultMessage: 'Video',
    },
    audio: {
        id: 'channel_storage_usage.category.audio',
        defaultMessage: 'Audio',
    },
    image: {
        id: 'channel_storage_usage.category.image',
        defaultMessage: 'Images',
    },
    document: {
        id: 'channel_storage_usage.category.document',
        defaultMessage: 'Documents',
    },
    archive: {
        id: 'channel_storage_usage.category.archive',
        defaultMessage: 'Archives',
    },
    other: {
        id: 'channel_storage_usage.category.other',
        defaultMessage: 'Other',
    },
});

const CATEGORY_ICON_CLASS: Record<FileStorageCategory, string> = {
    video: 'icon-file-video-outline',
    audio: 'icon-file-audio-outline',
    image: 'icon-file-image-outline',
    document: 'icon-file-text-outline',
    archive: 'icon-archive-outline',
    other: 'icon-file-generic-outline',
};

type Props = {
    channelId: string;
    initialUsage?: ChannelStorageUsage;
    compact?: boolean;
};

function ChannelStorageUsagePanel({channelId, initialUsage, compact = false}: Props) {
    const [usage, setUsage] = useState<ChannelStorageUsage | undefined>(initialUsage);
    const [loading, setLoading] = useState<boolean>(!initialUsage);
    const [error, setError] = useState<string | null>(null);

    const loadUsage = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await Client4.getChannelStorageUsage(channelId);
            setUsage(data);
        } catch (err) {
            setError((err as Error)?.message || 'Failed to load storage usage');
        } finally {
            setLoading(false);
        }
    }, [channelId]);

    useEffect(() => {
        if (initialUsage && initialUsage.channel_id === channelId) {
            setUsage(initialUsage);
            setLoading(false);
            setError(null);
            return;
        }
        loadUsage();
    }, [channelId, initialUsage, loadUsage]);

    if (loading) {
        return (
            <div className={`ChannelStorageUsage${compact ? ' ChannelStorageUsage--compact' : ''} ChannelStorageUsage--loading`}>
                <LoadingSpinner/>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`ChannelStorageUsage${compact ? ' ChannelStorageUsage--compact' : ''} ChannelStorageUsage--error`}>
                <p className='ChannelStorageUsage__errorText'>{error}</p>
                <Button
                    type='button'
                    emphasis='secondary'
                    onClick={loadUsage}
                >
                    <FormattedMessage
                        id='channel_storage_usage.retry'
                        defaultMessage='Retry'
                    />
                </Button>
            </div>
        );
    }

    if (!usage) {
        return null;
    }

    const totalBytes = usage.total_bytes || 0;
    const totalFiles = usage.total_files || 0;

    const categoryMap = new Map(usage.by_category.map((item) => [item.category, item]));
    const rows = FILE_STORAGE_CATEGORIES.map((category) => {
        const entry = categoryMap.get(category);
        const bytes = entry?.bytes ?? 0;
        const fileCount = entry?.file_count ?? 0;
        const percent = totalBytes > 0 ? (bytes / totalBytes) * 100 : 0;
        return {category, bytes, fileCount, percent};
    });

    return (
        <div
            className={`ChannelStorageUsage${compact ? ' ChannelStorageUsage--compact' : ''}`}
            data-testid='channelStorageUsagePanel'
        >
            <div className='ChannelStorageUsage__summary'>
                <div className='ChannelStorageUsage__stat'>
                    <span className='ChannelStorageUsage__statLabel'>
                        <FormattedMessage
                            id='channel_storage_usage.total_storage'
                            defaultMessage='Total storage'
                        />
                    </span>
                    <span
                        className='ChannelStorageUsage__statValue'
                        data-testid='channelStorageTotalBytes'
                    >
                        {fileSizeToString(totalBytes)}
                    </span>
                </div>
                <div className='ChannelStorageUsage__stat'>
                    <span className='ChannelStorageUsage__statLabel'>
                        <FormattedMessage
                            id='channel_storage_usage.total_files'
                            defaultMessage='Total files'
                        />
                    </span>
                    <span
                        className='ChannelStorageUsage__statValue'
                        data-testid='channelStorageTotalFiles'
                    >
                        {totalFiles}
                    </span>
                </div>
            </div>

            {totalFiles === 0 ? (
                <div className='ChannelStorageUsage__empty'>
                    <FormattedMessage
                        id='channel_storage_usage.empty'
                        defaultMessage='No files uploaded in this channel yet.'
                    />
                </div>
            ) : (
                <>
                    <div
                        className='ChannelStorageUsage__bar'
                        role='img'
                        aria-label='Storage distribution by file type'
                    >
                        {rows.filter((row) => row.bytes > 0).map((row) => (
                            <div
                                key={row.category}
                                className={`ChannelStorageUsage__segment ChannelStorageUsage__segment--${row.category}`}
                                style={{width: `${Math.max(row.percent, 0.5)}%`}}
                                title={`${row.category}: ${fileSizeToString(row.bytes)} (${row.percent.toFixed(1)}%)`}
                            />
                        ))}
                    </div>

                    <div className='ChannelStorageUsage__list'>
                        {rows.map((row) => (
                            <div
                                key={row.category}
                                className='ChannelStorageUsage__row'
                                data-testid={`channelStorageRow-${row.category}`}
                            >
                                <div className='ChannelStorageUsage__rowCategory'>
                                    <span className={`ChannelStorageUsage__dot ChannelStorageUsage__dot--${row.category}`}/>
                                    <i className={`icon ${CATEGORY_ICON_CLASS[row.category]} ChannelStorageUsage__icon`}/>
                                    <span className='ChannelStorageUsage__label'>
                                        <FormattedMessage {...categoryLabels[row.category]}/>
                                    </span>
                                </div>
                                <div className='ChannelStorageUsage__rowFiles'>
                                    <FormattedMessage
                                        id='channel_storage_usage.file_count'
                                        defaultMessage='{count, plural, one {# file} other {# files}}'
                                        values={{count: row.fileCount}}
                                    />
                                </div>
                                <div className='ChannelStorageUsage__rowSize'>
                                    {fileSizeToString(row.bytes)}
                                </div>
                                <div className='ChannelStorageUsage__rowPercent'>
                                    {`${row.percent.toFixed(1)}%`}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default ChannelStorageUsagePanel;
