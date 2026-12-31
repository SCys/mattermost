// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useEffect, useState} from 'react';
import {Modal} from 'react-bootstrap';
import {FormattedMessage, useIntl} from 'react-intl';
import {useDispatch} from 'react-redux';

import {Button} from '@mattermost/compass-ui/components/button';
import {SectionNotice} from '@mattermost/compass-ui/components/section-notice';
import type {Channel, ChannelStorageUsage} from '@mattermost/types/channels';

import {Client4} from 'mattermost-redux/client';

import {permanentDeleteChannel} from 'actions/views/channel';

import {fileSizeToString} from 'utils/utils';

import './permanent_delete_channel_modal.scss';

export type PermanentDeleteChannelModalProps = {
    channel: Pick<Channel, 'id' | 'name' | 'display_name' | 'type'>;
    onExited: () => void;
    onDeleted?: () => void;
    storageUsage?: ChannelStorageUsage;
};

function PermanentDeleteChannelModal({
    channel,
    onExited,
    onDeleted,
    storageUsage: initialUsage,
}: PermanentDeleteChannelModalProps) {
    const dispatch = useDispatch();
    const {formatMessage} = useIntl();

    const [show, setShow] = useState(true);
    const [confirmText, setConfirmText] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [storageUsage, setStorageUsage] = useState<ChannelStorageUsage | undefined>(initialUsage);

    useEffect(() => {
        if (initialUsage) {
            setStorageUsage(initialUsage);
            return undefined;
        }
        let cancelled = false;
        Client4.getChannelStorageUsage(channel.id).then((data) => {
            if (!cancelled) {
                setStorageUsage(data);
            }
        }).catch(() => {
            // Non-blocking: modal still works without storage preview.
        });
        return () => {
            cancelled = true;
        };
    }, [channel.id, initialUsage]);

    const onHide = () => {
        if (deleting) {
            return;
        }
        setShow(false);
    };

    const isConfirmed = confirmText === channel.name;

    const handleDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isConfirmed || deleting) {
            return;
        }

        setDeleting(true);
        setError(null);

        const result = await dispatch(permanentDeleteChannel(channel.id));
        if (result && 'error' in result && result.error) {
            setError((result.error as Error)?.message || formatMessage({
                id: 'permanent_delete_channel.error',
                defaultMessage: 'Failed to permanently delete channel.',
            }));
            setDeleting(false);
            return;
        }

        setDeleting(false);
        setShow(false);
        onDeleted?.();
    };

    return (
        <Modal
            dialogClassName='a11y__modal PermanentDeleteChannelModal'
            show={show}
            onHide={onHide}
            onExited={onExited}
            role='none'
            aria-labelledby='permanentDeleteChannelModalLabel'
            id='permanentDeleteChannelModal'
        >
            <form onSubmit={handleDelete}>
                <Modal.Header closeButton={!deleting}>
                    <Modal.Title
                        componentClass='h1'
                        id='permanentDeleteChannelModalLabel'
                    >
                        <FormattedMessage
                            id='permanent_delete_channel.title'
                            defaultMessage='Permanently Delete Channel'
                        />
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <SectionNotice
                        type='danger'
                        title={
                            <FormattedMessage
                                id='permanent_delete_channel.warning_title'
                                defaultMessage='This action cannot be undone'
                            />
                        }
                        description={
                            <FormattedMessage
                                id='permanent_delete_channel.warning_body'
                                defaultMessage='Permanently deleting <strong>{display_name}</strong> will irreversibly delete all messages, replies, and uploaded files and attachments from both the database and file storage.'
                                values={{
                                    display_name: channel.display_name,
                                    strong: (chunks) => <strong>{chunks}</strong>,
                                }}
                            />
                        }
                    />

                    {storageUsage && storageUsage.total_files > 0 && (
                        <div className='PermanentDeleteChannelModal__storageNotice'>
                            <FormattedMessage
                                id='permanent_delete_channel.storage_reclaim'
                                defaultMessage='This will remove <strong>{count, plural, one {# file} other {# files}}</strong> and reclaim <strong>{size}</strong> of storage.'
                                values={{
                                    count: storageUsage.total_files,
                                    size: fileSizeToString(storageUsage.total_bytes),
                                    strong: (chunks) => <strong>{chunks}</strong>,
                                }}
                            />
                        </div>
                    )}

                    <div className='PermanentDeleteChannelModal__confirm'>
                        <label htmlFor='permanentDeleteChannelConfirmInput'>
                            <FormattedMessage
                                id='permanent_delete_channel.confirm_label'
                                defaultMessage='Type <code>{channel_name}</code> to confirm permanent deletion:'
                                values={{
                                    channel_name: channel.name,
                                    code: (chunks) => <code className='PermanentDeleteChannelModal__channelName'>{chunks}</code>,
                                }}
                            />
                        </label>
                        <input
                            id='permanentDeleteChannelConfirmInput'
                            type='text'
                            className='form-control'
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            placeholder={channel.name}
                            autoComplete='off'
                            autoFocus={true}
                            disabled={deleting}
                        />
                    </div>

                    {error && (
                        <div
                            className='PermanentDeleteChannelModal__error'
                            role='alert'
                        >
                            {error}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        type='button'
                        emphasis='tertiary'
                        onClick={onHide}
                        disabled={deleting}
                    >
                        <FormattedMessage
                            id='permanent_delete_channel.cancel'
                            defaultMessage='Cancel'
                        />
                    </Button>
                    <Button
                        type='submit'
                        id='permanentDeleteChannelModalDeleteButton'
                        destructive={true}
                        disabled={!isConfirmed || deleting}
                    >
                        {deleting ? (
                            <FormattedMessage
                                id='permanent_delete_channel.deleting'
                                defaultMessage='Deleting...'
                            />
                        ) : (
                            <FormattedMessage
                                id='permanent_delete_channel.confirm'
                                defaultMessage='Delete Permanently'
                            />
                        )}
                    </Button>
                </Modal.Footer>
            </form>
        </Modal>
    );
}

export default PermanentDeleteChannelModal;
