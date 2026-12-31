// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {type JSX} from 'react';
import {FormattedMessage, defineMessage, useIntl} from 'react-intl';

import {ArchiveArrowUpOutlineIcon, ArchiveOutlineIcon, TrashCanOutlineIcon} from '@mattermost/compass-icons/components';
import {AdminPanelFooter} from '@mattermost/compass-ui/components/admin-panel-footer';
import {Button} from '@mattermost/compass-ui/components/button';
import {Icon} from '@mattermost/compass-ui/components/icon';
import type {Channel} from '@mattermost/types/channels';
import type {Team} from '@mattermost/types/teams';

import SharedChannelIndicator from 'components/shared_channel_indicator';
import AdminPanel from 'components/widgets/admin_console/admin_panel';

import './channel_profile.scss';
interface ChannelProfileProps {
    channel: Partial<Channel>;
    team?: Team;
    onToggleArchive?: () => void;
    onPermanentDelete?: () => void;
    enableAPIChannelDeletion?: boolean;
    isDefault?: boolean;
    isArchived: boolean;
    isDisabled?: boolean;
}

export const ChannelProfile = (props: ChannelProfileProps): JSX.Element => {
    const {formatMessage} = useIntl();
    const {team, channel, isArchived, isDisabled, enableAPIChannelDeletion, isDefault} = props;

    const archiveBtn = isArchived ?
        defineMessage({id: 'admin.channel_settings.channel_details.unarchiveChannel', defaultMessage: 'Unarchive Channel'}) :
        defineMessage({id: 'admin.channel_settings.channel_details.archiveChannel', defaultMessage: 'Archive Channel'});

    let sharedBlock;
    if (channel.shared && channel.type) {
        sharedBlock = (
            <div className='channel-organizations'>
                <b>
                    <FormattedMessage
                        id='admin.channelSettings.channelDetail.channel_organizations'
                        defaultMessage='Organizations'
                    />
                </b>
                <br/>
                <SharedChannelIndicator
                    className='shared-channel-icon'
                />
                <FormattedMessage
                    id='admin.channel_settings.channel_detail.channelOrganizationsMessage'
                    defaultMessage='Shared with trusted organizations'
                />
            </div>
        );
    }

    return (
        <AdminPanel
            id='channel_profile'
            title={defineMessage({id: 'admin.channel_settings.channel_detail.profileTitle', defaultMessage: 'Channel Profile'})}
            subtitle={defineMessage({id: 'admin.channel_settings.channel_detail.profileDescription', defaultMessage: 'Summary of the channel, including the channel name.'})}
            footer={
                <AdminPanelFooter
                    leftActions={
                        <div style={{display: 'flex', gap: 8}}>
                            <Button
                                type='button'
                                emphasis='secondary'
                                destructive={!isArchived}
                                disabled={isDisabled}
                                onClick={props.onToggleArchive}
                                leadingIcon={(
                                    <Icon
                                        glyph={isArchived ? <ArchiveArrowUpOutlineIcon/> : <ArchiveOutlineIcon/>}
                                    />
                                )}
                            >
                                <FormattedMessage {...archiveBtn}/>
                            </Button>
                            {!isDefault && (
                                <Button
                                    type='button'
                                    emphasis='secondary'
                                    destructive={true}
                                    disabled={isDisabled || !enableAPIChannelDeletion}
                                    onClick={props.onPermanentDelete}
                                    title={enableAPIChannelDeletion ? undefined : formatMessage({
                                        id: 'admin.channel_settings.channel_details.permanentDeleteDisabled',
                                        defaultMessage: 'Enable ServiceSettings.EnableAPIChannelDeletion in config to permanently delete channels.',
                                    })}
                                    leadingIcon={(
                                        <Icon glyph={<TrashCanOutlineIcon/>}/>
                                    )}
                                >
                                    <FormattedMessage
                                        id='admin.channel_settings.channel_details.permanentDeleteChannel'
                                        defaultMessage='Delete Permanently'
                                    />
                                </Button>
                            )}
                        </div>
                    }
                />
            }
        >
            <div className='AdminChannelDetails channel-desc-col'>
                <div className='channel-name'>
                    <b>
                        <FormattedMessage
                            id='admin.channelSettings.channelDetail.channelName'
                            defaultMessage='Name'
                        />
                    </b>
                    <br/>
                    {channel.display_name}
                </div>
                <div className='channel-team'>
                    <b>
                        <FormattedMessage
                            id='admin.channelSettings.channelDetail.channelTeam'
                            defaultMessage='Team'
                        />
                    </b>
                    <br/>
                    {team?.display_name}
                </div>
                {sharedBlock}
            </div>
        </AdminPanel>
    );
};
