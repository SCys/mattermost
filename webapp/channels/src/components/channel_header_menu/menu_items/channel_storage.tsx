// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo} from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch} from 'react-redux';

import type {Channel} from '@mattermost/types/channels';

import {openModal} from 'actions/views/modals';

import ChannelSettingsModal from 'components/channel_settings_modal/channel_settings_modal';
import * as Menu from 'components/menu';

import {ModalIdentifiers} from 'utils/constants';

type Props = {
    channel: Channel;
};

const ChannelStorageMenuItem = ({channel}: Props) => {
    const dispatch = useDispatch();

    const handleOpenStorage = () => {
        dispatch(
            openModal({
                modalId: ModalIdentifiers.CHANNEL_SETTINGS,
                dialogType: ChannelSettingsModal,
                dialogProps: {
                    channelId: channel.id,
                    focusOriginElement: 'channelHeaderDropdownButton',
                    isOpen: true,
                    initialTab: 'storage',
                },
            }),
        );
    };

    return (
        <Menu.Item
            id='channelStorageUsage'
            leadingElement={<i className='icon icon-folder-outline'/>}
            onClick={handleOpenStorage}
            labels={
                <FormattedMessage
                    id='channel_header.storage_usage'
                    defaultMessage='Storage Usage'
                />
            }
        />
    );
};

export default memo(ChannelStorageMenuItem);
