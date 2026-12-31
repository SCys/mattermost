// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {Client4} from 'mattermost-redux/client';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';

import PermanentDeleteChannelModal from './permanent_delete_channel_modal';

jest.mock('mattermost-redux/client', () => ({
    Client4: {
        getChannelStorageUsage: jest.fn(),
        permanentDeleteChannel: jest.fn(),
    },
}));

const mockedGetUsage = Client4.getChannelStorageUsage as jest.MockedFunction<typeof Client4.getChannelStorageUsage>;
const mockedDelete = Client4.permanentDeleteChannel as jest.MockedFunction<typeof Client4.permanentDeleteChannel>;

describe('PermanentDeleteChannelModal', () => {
    const channel = {
        id: '12345678901234567890123456',
        name: 'my-channel',
        display_name: 'My Channel',
        type: 'O' as const,
        team_id: 'team1',
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockedGetUsage.mockResolvedValue({
            channel_id: channel.id,
            total_bytes: 2048,
            total_files: 2,
            by_category: [],
        });
    });

    test('requires typing channel name before enabling delete button', async () => {
        mockedDelete.mockResolvedValue({status: 'OK'});
        const onDeleted = jest.fn();

        renderWithContext(
            <PermanentDeleteChannelModal
                channel={channel}
                onExited={jest.fn()}
                onDeleted={onDeleted}
            />,
            {
                entities: {
                    channels: {
                        channels: {[channel.id]: channel},
                        currentChannelId: 'other-channel',
                    },
                    teams: {
                        currentTeamId: 'team1',
                        teams: {team1: {id: 'team1', name: 'team-one'}},
                    },
                },
            } as any,
        );

        const deleteBtn = screen.getByRole('button', {name: 'Delete Permanently'});
        expect(deleteBtn).toBeDisabled();

        const input = screen.getByPlaceholderText('my-channel');
        await userEvent.type(input, 'wrong-name');
        expect(deleteBtn).toBeDisabled();

        await userEvent.clear(input);
        await userEvent.type(input, 'my-channel');
        expect(deleteBtn).toBeEnabled();

        await userEvent.click(deleteBtn);

        await waitFor(() => {
            expect(mockedDelete).toHaveBeenCalledWith(channel.id);
        });
        expect(onDeleted).toHaveBeenCalled();
    });
});
