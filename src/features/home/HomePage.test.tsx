import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { useTaskStore } from '@/stores/taskStore';
import { renderWithPanelBars } from '@/test-utils/renderWithPanelBars';
import HomePage from './HomePage';
import { resetInitialConnectionCheck } from './homeAutoRedirect';

vi.mock('@/hooks/useScrollRestoration', () => ({
    useScrollRestoration: vi.fn(),
}));

vi.mock('@/services/aria2SettingService', () => ({
    aria2SettingService: {
        getAria2Status: vi.fn(async () => ({ success: true, data: { version: '1.37.0' } })),
    },
}));

function LocationDisplay() {
    const location = useLocation();

    return <div data-testid="location">{location.pathname}</div>;
}

function renderPage(initialEntry = '/home') {
    return renderWithPanelBars(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route path="/home" element={<HomePage />} />
                <Route path="/ariang/rpc" element={<div>RPC Settings Page</div>} />
            </Routes>
            <LocationDisplay />
        </MemoryRouter>,
    );
}

afterEach(() => {
    vi.useRealTimers();
    resetInitialConnectionCheck();
    useTaskStore.setState({ rpcStatus: 'Connecting' });
});

describe('HomePage', () => {
    it('renders the home content before the grace period expires', async () => {
        vi.useFakeTimers();
        useTaskStore.setState({ rpcStatus: 'Disconnected' });

        renderPage();

        await act(async () => {
            vi.advanceTimersByTime(1000);
        });

        expect(screen.getByText('Connection Status')).toBeTruthy();
        expect(screen.getByText('Disconnected')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tasks' })).toBeTruthy();
        expect(screen.queryByText('RPC Settings Page')).toBeNull();
        expect(screen.getByTestId('location').textContent).toBe('/home');
    });

    it('redirects to the rpc settings page when not connected within 2 seconds', async () => {
        vi.useFakeTimers();
        useTaskStore.setState({ rpcStatus: 'Disconnected' });

        renderPage();

        await act(async () => {
            vi.advanceTimersByTime(1999);
        });

        expect(screen.getByTestId('location').textContent).toBe('/home');

        await act(async () => {
            vi.advanceTimersByTime(1);
        });

        expect(screen.getByText('RPC Settings Page')).toBeTruthy();
        expect(screen.getByTestId('location').textContent).toBe('/ariang/rpc');
    });

    it('does not redirect when connected within 2 seconds', async () => {
        vi.useFakeTimers();
        useTaskStore.setState({ rpcStatus: 'Connecting' });

        renderPage();

        await act(async () => {
            useTaskStore.setState({ rpcStatus: 'Connected' });
            vi.advanceTimersByTime(2000);
        });

        expect(screen.queryByText('RPC Settings Page')).toBeNull();
        expect(screen.getByTestId('location').textContent).toBe('/home');
        expect(screen.getByText('Connected')).toBeTruthy();
    });

    it('does not redirect when already connected', async () => {
        vi.useFakeTimers();
        useTaskStore.setState({ rpcStatus: 'Connected' });

        renderPage();

        await act(async () => {
            vi.advanceTimersByTime(2000);
        });

        expect(screen.queryByText('RPC Settings Page')).toBeNull();
        expect(screen.getByTestId('location').textContent).toBe('/home');
    });

    it('redirects only once per app launch', async () => {
        vi.useFakeTimers();
        useTaskStore.setState({ rpcStatus: 'Disconnected' });

        const first = renderPage();

        await act(async () => {
            vi.advanceTimersByTime(2000);
        });

        expect(screen.getByTestId('location').textContent).toBe('/ariang/rpc');

        first.unmount();

        renderPage('/home');

        await act(async () => {
            vi.advanceTimersByTime(2000);
        });

        expect(screen.queryByText('RPC Settings Page')).toBeNull();
        expect(screen.getByTestId('location').textContent).toBe('/home');
        expect(screen.getByText('Connection Status')).toBeTruthy();
    });

    it('shows the connection status and function entries when connected', async () => {
        useTaskStore.setState({ rpcStatus: 'Connected' });

        renderPage();

        expect(screen.getByText('Connection Status')).toBeTruthy();
        expect(screen.getByText('Connected')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tasks' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy();
        expect(await screen.findByText('1.37.0')).toBeTruthy();
    });

    it('restores the home scroll position for both connection states', () => {
        useTaskStore.setState({ rpcStatus: 'Disconnected' });

        const first = renderPage();

        expect(vi.mocked(useScrollRestoration)).toHaveBeenCalledWith('home');

        first.unmount();
        vi.mocked(useScrollRestoration).mockClear();

        useTaskStore.setState({ rpcStatus: 'Connected' });

        renderPage();

        expect(vi.mocked(useScrollRestoration)).toHaveBeenCalledWith('home');
    });
});
