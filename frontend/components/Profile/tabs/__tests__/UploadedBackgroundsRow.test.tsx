// Egridna: the "Yours" row of the background picker.
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import UploadedBackgroundsRow from '../UploadedBackgroundsRow';
import * as service from '../../../../utils/backgroundsService';

jest.mock('react-i18next', () => {
    const t = (key: string, fallback?: any) =>
        typeof fallback === 'string' ? fallback : key;
    const value = { t };
    return { useTranslation: () => value };
});

const showErrorToast = jest.fn();
jest.mock('../../../Shared/ToastContext', () => ({
    useToast: () => ({ showErrorToast, showSuccessToast: jest.fn() }),
}));

jest.mock('../../../../utils/backgroundsService', () => ({
    ...jest.requireActual('../../../../utils/backgroundsService'),
    listUploadedBackgrounds: jest.fn(),
    uploadBackground: jest.fn(),
    deleteUploadedBackground: jest.fn(),
}));

const mocked = service as jest.Mocked<typeof service>;

const picture = (n: number) => ({
    id: `upload:bg-1-${n}.png`,
    filename: `bg-1-${n}.png`,
    url: `/uploads/backgrounds/bg-1-${n}.png`,
});

beforeEach(() => {
    jest.clearAllMocks();
});

describe('UploadedBackgroundsRow', () => {
    it('uploads a picture and picks it', async () => {
        mocked.listUploadedBackgrounds.mockResolvedValue([]);
        mocked.uploadBackground.mockResolvedValue(picture(1));
        const onChange = jest.fn();
        render(
            <UploadedBackgroundsRow
                contentBackground={null}
                onContentBackgroundChange={onChange}
            />
        );

        const file = new File(['x'], 'pic.png', { type: 'image/png' });
        fireEvent.change(screen.getByTestId('upload-background-input'), {
            target: { files: [file] },
        });

        await waitFor(() =>
            expect(onChange).toHaveBeenCalledWith('upload:bg-1-1.png')
        );
        expect(screen.getByText('(1/5)')).toBeInTheDocument();
    });

    it('refuses a picture over 5MB before sending it', async () => {
        mocked.listUploadedBackgrounds.mockResolvedValue([]);
        render(
            <UploadedBackgroundsRow
                contentBackground={null}
                onContentBackgroundChange={jest.fn()}
            />
        );

        const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'b.png', {
            type: 'image/png',
        });
        fireEvent.change(screen.getByTestId('upload-background-input'), {
            target: { files: [big] },
        });

        expect(showErrorToast).toHaveBeenCalled();
        expect(mocked.uploadBackground).not.toHaveBeenCalled();
    });

    it('hides the upload tile once five pictures are kept', async () => {
        mocked.listUploadedBackgrounds.mockResolvedValue(
            [1, 2, 3, 4, 5].map(picture)
        );
        render(
            <UploadedBackgroundsRow
                contentBackground={null}
                onContentBackgroundChange={jest.fn()}
            />
        );

        await screen.findByText('(5/5)');
        expect(screen.queryByTestId('upload-background')).toBeNull();
    });

    it('deleting the chosen picture clears the background', async () => {
        mocked.listUploadedBackgrounds.mockResolvedValue([picture(1)]);
        mocked.deleteUploadedBackground.mockResolvedValue();
        const onChange = jest.fn();
        render(
            <UploadedBackgroundsRow
                contentBackground="upload:bg-1-1.png"
                onContentBackgroundChange={onChange}
            />
        );

        fireEvent.click(
            await screen.findByRole('button', { name: 'Delete this picture' })
        );

        await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
        expect(mocked.deleteUploadedBackground).toHaveBeenCalledWith(
            'bg-1-1.png'
        );
    });
});
