// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';
import {useSelector} from 'react-redux';
import {Link} from 'react-router-dom';

import {TrashCanOutlineIcon} from '@mattermost/compass-icons/components';
import {Button} from '@mattermost/compass-ui/components/button';
import type {ChannelStorageUsageWithInfo, FileStorageCategory} from '@mattermost/types/channels';

import {Client4} from 'mattermost-redux/client';
import {getConfig} from 'mattermost-redux/selectors/entities/general';

import {FILE_STORAGE_CATEGORIES, categoryLabels} from 'components/channel_storage_usage/channel_storage_usage';
import {ChannelIcon} from 'components/channel_type_icon';
import PermanentDeleteChannelModal from 'components/permanent_delete_channel_modal/permanent_delete_channel_modal';
import LoadingSpinner from 'components/widgets/loading/loading_spinner';

import Constants from 'utils/constants';
import {fileSizeToString} from 'utils/utils';

import type {GlobalState} from 'types/store';

import './channel_storage_ranking.scss';

const PAGE_SIZE = 20;

function getCategoryBytes(channel: ChannelStorageUsageWithInfo, category: FileStorageCategory): number {
    const entry = channel.by_category.find((item) => item.category === category);
    return entry?.bytes ?? 0;
}

function ChannelStorageRanking() {
    const {formatMessage} = useIntl();
    const enableAPIChannelDeletion = useSelector((state: GlobalState) => getConfig(state).EnableAPIChannelDeletion === 'true');

    const [page, setPage] = useState(0);
    const [includeDeleted, setIncludeDeleted] = useState(true);
    const [channels, setChannels] = useState<ChannelStorageUsageWithInfo[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [channelToDelete, setChannelToDelete] = useState<ChannelStorageUsageWithInfo | null>(null);

    const loadRanking = useCallback(async (targetPage: number, includeArchived: boolean) => {
        setLoading(true);
        setError(null);
        try {
            const data = await Client4.getChannelsStorageUsageRanking(targetPage, PAGE_SIZE, includeArchived);
            setChannels(data.channels || []);
            setTotalCount(data.total_count || 0);
        } catch (err) {
            setError((err as Error)?.message || formatMessage({
                id: 'admin.channel_storage_ranking.error',
                defaultMessage: 'Failed to load channel storage usage ranking.',
            }));
        } finally {
            setLoading(false);
        }
    }, [formatMessage]);

    useEffect(() => {
        loadRanking(page, includeDeleted);
    }, [page, includeDeleted, loadRanking]);

    const handleToggleIncludeDeleted = (e: React.ChangeEvent<HTMLInputElement>) => {
        setIncludeDeleted(e.target.checked);
        setPage(0);
    };

    const startCount = totalCount === 0 ? 0 : (page * PAGE_SIZE) + 1;
    const endCount = Math.min((page + 1) * PAGE_SIZE, totalCount);
    const hasPrev = page > 0;
    const hasNext = endCount < totalCount;

    return (
        <div
            className='ChannelStorageRanking'
            data-testid='channelStorageRanking'
        >
            <div className='ChannelStorageRanking__toolbar'>
                <label className='ChannelStorageRanking__checkboxLabel'>
                    <input
                        type='checkbox'
                        checked={includeDeleted}
                        onChange={handleToggleIncludeDeleted}
                    />
                    <span>
                        <FormattedMessage
                            id='admin.channel_storage_ranking.include_archived'
                            defaultMessage='Include archived channels'
                        />
                    </span>
                </label>
                <div className='ChannelStorageRanking__range'>
                    <FormattedMessage
                        id='admin.channel_storage_ranking.range'
                        defaultMessage='{start} - {end} of {total}'
                        values={{start: startCount, end: endCount, total: totalCount}}
                    />
                </div>
            </div>

            {loading && (
                <div className='ChannelStorageRanking__state'>
                    <LoadingSpinner/>
                </div>
            )}

            {!loading && error && (
                <div className='ChannelStorageRanking__state ChannelStorageRanking__error'>
                    <p>{error}</p>
                    <Button
                        type='button'
                        emphasis='secondary'
                        onClick={() => loadRanking(page, includeDeleted)}
                    >
                        <FormattedMessage
                            id='admin.channel_storage_ranking.retry'
                            defaultMessage='Retry'
                        />
                    </Button>
                </div>
            )}

            {!loading && !error && channels.length === 0 && (
                <div className='ChannelStorageRanking__state'>
                    <FormattedMessage
                        id='admin.channel_storage_ranking.empty'
                        defaultMessage='No channels found.'
                    />
                </div>
            )}

            {!loading && !error && channels.length > 0 && (
                <div className='ChannelStorageRanking__tableWrapper'>
                    <table className='ChannelStorageRanking__table'>
                        <thead>
                            <tr>
                                <th>
                                    <FormattedMessage
                                        id='admin.channel_storage_ranking.col_channel'
                                        defaultMessage='Channel'
                                    />
                                </th>
                                <th>
                                    <FormattedMessage
                                        id='admin.channel_storage_ranking.col_team'
                                        defaultMessage='Team'
                                    />
                                </th>
                                <th className='is-numeric'>
                                    <FormattedMessage
                                        id='admin.channel_storage_ranking.col_total'
                                        defaultMessage='Total'
                                    />
                                </th>
                                {FILE_STORAGE_CATEGORIES.map((category) => (
                                    <th
                                        key={category}
                                        className='is-numeric'
                                    >
                                        <FormattedMessage {...categoryLabels[category]}/>
                                    </th>
                                ))}
                                <th className='is-actions'>
                                    <FormattedMessage
                                        id='admin.channel_storage_ranking.col_actions'
                                        defaultMessage='Actions'
                                    />
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {channels.map((ch) => {
                                const canDelete = enableAPIChannelDeletion && ch.channel_name !== Constants.DEFAULT_CHANNEL;
                                return (
                                    <tr
                                        key={ch.channel_id}
                                        data-testid={`storage-ranking-row-${ch.channel_id}`}
                                    >
                                        <td>
                                            <div className='ChannelStorageRanking__channelCell'>
                                                <ChannelIcon
                                                    channel={{
                                                        type: ch.channel_type,
                                                        delete_at: ch.channel_delete_at,
                                                    } as any}
                                                    className='ChannelStorageRanking__channelIcon'
                                                />
                                                <Link
                                                    to={`/admin_console/user_management/channels/${ch.channel_id}`}
                                                    className='ChannelStorageRanking__channelName'
                                                >
                                                    {ch.channel_display_name || ch.channel_name}
                                                </Link>
                                                {ch.channel_delete_at > 0 && (
                                                    <span className='ChannelStorageRanking__archivedBadge'>
                                                        <FormattedMessage
                                                            id='admin.channel_storage_ranking.archived_badge'
                                                            defaultMessage='Archived'
                                                        />
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>{ch.team_display_name || ch.team_name}</td>
                                        <td className='is-numeric'>
                                            <div className='ChannelStorageRanking__totalSize'>
                                                {fileSizeToString(ch.total_bytes)}
                                            </div>
                                            <div className='ChannelStorageRanking__fileCount'>
                                                <FormattedMessage
                                                    id='channel_storage_usage.file_count'
                                                    defaultMessage='{count, plural, one {# file} other {# files}}'
                                                    values={{count: ch.total_files}}
                                                />
                                            </div>
                                        </td>
                                        {FILE_STORAGE_CATEGORIES.map((category) => (
                                            <td
                                                key={category}
                                                className='is-numeric'
                                            >
                                                {fileSizeToString(getCategoryBytes(ch, category))}
                                            </td>
                                        ))}
                                        <td className='is-actions'>
                                            <div className='ChannelStorageRanking__actions'>
                                                <Link to={`/admin_console/user_management/channels/${ch.channel_id}`}>
                                                    <FormattedMessage
                                                        id='admin.channel_settings.channel_row.configure'
                                                        defaultMessage='Edit'
                                                    />
                                                </Link>
                                                {canDelete && (
                                                    <button
                                                        type='button'
                                                        className='ChannelStorageRanking__deleteBtn'
                                                        onClick={() => setChannelToDelete(ch)}
                                                        title={formatMessage({
                                                            id: 'admin.channel_storage_ranking.delete_title',
                                                            defaultMessage: 'Delete Permanently',
                                                        })}
                                                        aria-label={formatMessage({
                                                            id: 'admin.channel_storage_ranking.delete_aria',
                                                            defaultMessage: 'Permanently delete {name}',
                                                        }, {name: ch.channel_display_name || ch.channel_name})}
                                                    >
                                                        <TrashCanOutlineIcon size={16}/>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {totalCount > PAGE_SIZE && (
                <div className='ChannelStorageRanking__pagination'>
                    <Button
                        type='button'
                        emphasis='secondary'
                        disabled={!hasPrev || loading}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                    >
                        <FormattedMessage
                            id='admin.channel_storage_ranking.prev'
                            defaultMessage='Previous'
                        />
                    </Button>
                    <Button
                        type='button'
                        emphasis='secondary'
                        disabled={!hasNext || loading}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        <FormattedMessage
                            id='admin.channel_storage_ranking.next'
                            defaultMessage='Next'
                        />
                    </Button>
                </div>
            )}

            {channelToDelete && (
                <PermanentDeleteChannelModal
                    channel={{
                        id: channelToDelete.channel_id,
                        name: channelToDelete.channel_name,
                        display_name: channelToDelete.channel_display_name,
                        type: channelToDelete.channel_type,
                    }}
                    storageUsage={{
                        channel_id: channelToDelete.channel_id,
                        total_bytes: channelToDelete.total_bytes,
                        total_files: channelToDelete.total_files,
                        by_category: channelToDelete.by_category,
                    }}
                    onExited={() => setChannelToDelete(null)}
                    onDeleted={() => loadRanking(page, includeDeleted)}
                />
            )}
        </div>
    );
}

export default ChannelStorageRanking;
