// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {ChannelStorageUsage} from '@mattermost/types/channels';

import {Client4} from 'mattermost-redux/client';

import {renderWithContext, screen, waitFor} from 'tests/react_testing_utils';

import ChannelStorageUsagePanel from './channel_storage_usage';

jest.mock('mattermost-redux/client', () => ({
    Client4: {
        getChannelStorageUsage: jest.fn(),
    },
}));

const mockedGetUsage = Client4.getChannelStorageUsage as jest.MockedFunction<typeof Client4.getChannelStorageUsage>;

const sampleUsage: ChannelStorageUsage = {
    channel_id: 'ch1',
    total_bytes: 2048 * 1024,
    total_files: 4,
    by_category: [
        {category: 'video', bytes: 1024 * 1024, file_count: 1},
        {category: 'audio', bytes: 512 * 1024, file_count: 1},
        {category: 'image', bytes: 256 * 1024, file_count: 1},
        {category: 'document', bytes: 256 * 1024, file_count: 1},
        {category: 'archive', bytes: 0, file_count: 0},
        {category: 'other', bytes: 0, file_count: 0},
    ],
};

describe('ChannelStorageUsagePanel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('renders provided initialUsage breakdown by category', () => {
        renderWithContext(
            <ChannelStorageUsagePanel
                channelId='ch1'
                initialUsage={sampleUsage}
            />,
        );

        expect(screen.getByTestId('channelStorageTotalBytes')).toHaveTextContent('2MB');
        expect(screen.getByTestId('channelStorageTotalFiles')).toHaveTextContent('4');
        expect(screen.getByTestId('channelStorageRow-video')).toHaveTextContent('50.0%');
        expect(screen.getByTestId('channelStorageRow-audio')).toHaveTextContent('25.0%');
        expect(screen.getByTestId('channelStorageRow-image')).toHaveTextContent('12.5%');
        expect(screen.getByTestId('channelStorageRow-document')).toHaveTextContent('12.5%');
        expect(screen.getByTestId('channelStorageRow-archive')).toHaveTextContent('0.0%');
        expect(mockedGetUsage).not.toHaveBeenCalled();
    });

    test('fetches usage when initialUsage is not provided', async () => {
        mockedGetUsage.mockResolvedValueOnce(sampleUsage);

        renderWithContext(<ChannelStorageUsagePanel channelId='ch1'/>);

        await waitFor(() => {
            expect(screen.getByTestId('channelStorageTotalBytes')).toHaveTextContent('2MB');
        });
        expect(mockedGetUsage).toHaveBeenCalledWith('ch1');
    });

    test('renders empty state when channel has no files', () => {
        const emptyUsage: ChannelStorageUsage = {
            channel_id: 'ch2',
            total_bytes: 0,
            total_files: 0,
            by_category: [],
        };

        renderWithContext(
            <ChannelStorageUsagePanel
                channelId='ch2'
                initialUsage={emptyUsage}
            />,
        );

        expect(screen.getByText('No files uploaded in this channel yet.')).toBeInTheDocument();
    });
});
