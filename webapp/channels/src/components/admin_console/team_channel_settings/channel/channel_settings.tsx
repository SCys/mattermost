// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useState} from 'react';
import {FormattedMessage, defineMessage} from 'react-intl';

import ChannelsList from 'components/admin_console/team_channel_settings/channel/list';
import ChannelStorageRanking from 'components/admin_console/team_channel_settings/channel/list/channel_storage_ranking';
import AdminHeader from 'components/widgets/admin_console/admin_header';
import AdminPanel from 'components/widgets/admin_console/admin_panel';

type Props = {
    siteName?: string;
};

type ViewMode = 'list' | 'storage';

export const ChannelsSettings = ({siteName}: Props) => {
    const [viewMode, setViewMode] = useState<ViewMode>('list');

    return (
        <div className='wrapper--fixed'>
            <AdminHeader>
                <FormattedMessage
                    id='admin.channel_settings.groupsPageTitle'
                    defaultMessage='{siteName} Channels'
                    values={{siteName}}
                />
            </AdminHeader>

            <div className='admin-console__wrapper'>
                <div className='admin-console__content'>
                    <div
                        className='btn-group'
                        role='tablist'
                        style={{marginBottom: 16}}
                    >
                        <button
                            type='button'
                            role='tab'
                            aria-selected={viewMode === 'list'}
                            className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-tertiary'}`}
                            onClick={() => setViewMode('list')}
                        >
                            <FormattedMessage
                                id='admin.channel_settings.tab_all_channels'
                                defaultMessage='All Channels'
                            />
                        </button>
                        <button
                            type='button'
                            role='tab'
                            aria-selected={viewMode === 'storage'}
                            className={`btn btn-sm ${viewMode === 'storage' ? 'btn-primary' : 'btn-tertiary'}`}
                            onClick={() => setViewMode('storage')}
                        >
                            <FormattedMessage
                                id='admin.channel_settings.tab_storage_ranking'
                                defaultMessage='Storage Usage Ranking'
                            />
                        </button>
                    </div>
                    <AdminPanel
                        id='channels'
                        title={viewMode === 'list' ?
                            defineMessage({id: 'admin.channel_settings.title', defaultMessage: 'Channels'}) :
                            defineMessage({id: 'admin.channel_settings.storage_ranking_title', defaultMessage: 'Channel Storage Usage'})}
                        subtitle={viewMode === 'list' ?
                            defineMessage({id: 'admin.channel_settings.description', defaultMessage: 'Manage channel settings.'}) :
                            defineMessage({id: 'admin.channel_settings.storage_ranking_description', defaultMessage: 'Channels sorted by total file storage usage across all file types.'})}
                        subtitleValues={{startCount: 0, endCount: 1, total: 0}}
                    >
                        {viewMode === 'list' ? <ChannelsList/> : <ChannelStorageRanking/>}
                    </AdminPanel>
                </div>
            </div>
        </div>
    );
};
