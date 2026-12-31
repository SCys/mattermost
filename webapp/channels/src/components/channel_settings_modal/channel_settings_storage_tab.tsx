// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {FormattedMessage} from 'react-intl';

import type {Channel} from '@mattermost/types/channels';

import ChannelStorageUsagePanel from 'components/channel_storage_usage/channel_storage_usage';

type Props = {
    channel: Channel;
};

function ChannelSettingsStorageTab({channel}: Props) {
    return (
        <div className='ChannelSettingsModal__storageTab'>
            <div className='ChannelSettingsModal__infoTabTitle'>
                <FormattedMessage
                    id='channel_settings.storage.title'
                    defaultMessage='Storage Usage'
                />
            </div>
            <p className='Input_subheading'>
                <FormattedMessage
                    id='channel_settings.storage.description'
                    defaultMessage='Breakdown of file storage used by this channel by file type.'
                />
            </p>
            <ChannelStorageUsagePanel channelId={channel.id}/>
        </div>
    );
}

export default ChannelSettingsStorageTab;
