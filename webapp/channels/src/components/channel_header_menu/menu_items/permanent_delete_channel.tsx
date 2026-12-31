// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo} from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch} from 'react-redux';

import {TrashCanOutlineIcon} from '@mattermost/compass-icons/components';
import type {Channel} from '@mattermost/types/channels';

import {openModal} from 'actions/views/modals';

import * as Menu from 'components/menu';
import PermanentDeleteChannelModal from 'components/permanent_delete_channel_modal/permanent_delete_channel_modal';

import {ModalIdentifiers} from 'utils/constants';

type Props = {
    channel: Channel;
};

const PermanentDeleteChannelMenuItem = ({channel}: Props) => {
    const dispatch = useDispatch();

    const handlePermanentDelete = () => {
        dispatch(
            openModal({
                modalId: ModalIdentifiers.PERMANENT_DELETE_CHANNEL,
                dialogType: PermanentDeleteChannelModal,
                dialogProps: {
                    channel,
                },
            }),
        );
    };

    return (
        <Menu.Item
            id='channelPermanentDeleteChannel'
            leadingElement={<TrashCanOutlineIcon size={18}/>}
            onClick={handlePermanentDelete}
            labels={
                <FormattedMessage
                    id='channel_header.permanent_delete'
                    defaultMessage='Delete Permanently'
                />
            }
            isDestructive={true}
        />
    );
};

export default memo(PermanentDeleteChannelMenuItem);
