import { useEffect } from 'react';
import { ListTodo, Home, CirclePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import SettingsItem from '@/components/settings/SettingsItem';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { useTaskStore } from '@/stores/taskStore';
import RpcConnectionCard from './RpcConnectionCard';
import TopBar from '@/components/TopBar';
import SettingsSection from '@/components/settings/SettingsSection';
import SettingsMenu from '@/features/settings/SettingsMenu';
import AriaNgSettingsMenu from '@/features/settings/AriaNgSettingsMenu';
import { hasHandledInitialConnection, markInitialConnectionHandled } from './homeAutoRedirect';

export default function HomePage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    useScrollRestoration('home');

    useEffect(() => {
        if (hasHandledInitialConnection()) {
            return;
        }

        if (useTaskStore.getState().rpcStatus === 'Connected') {
            markInitialConnectionHandled();
            return;
        }

        let connected = false;

        const unsubscribe = useTaskStore.subscribe((state) => {
            if (state.rpcStatus === 'Connected') {
                connected = true;
            }
        });

        const timer = window.setTimeout(() => {
            if (connected || useTaskStore.getState().rpcStatus === 'Connected') {
                markInitialConnectionHandled();
                return;
            }

            markInitialConnectionHandled();
            navigate('/ariang/rpc', { replace: true });
        }, 2000);

        return () => {
            unsubscribe();
            window.clearTimeout(timer);
        };
    }, [navigate]);

    return (
        <>
            <TopBar>
                <div className="toolbar-title-container">
                    <span className="toolbar-icon-btn">
                        <Home className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span className="toolbar-title-text">Aria2</span>
                </div>
            </TopBar>

            <section className="space-y-3">
                <RpcConnectionCard />

                <SettingsSection title={t('Tasks')}>
                    <SettingsItem
                        icon={ListTodo}
                        label={t('Tasks')}
                        indicator={{ type: 'navigate' }}
                        to="/tasks/downloading"
                    />
                    <SettingsItem
                        icon={CirclePlus}
                        label={t('New')}
                        indicator={{ type: 'navigate' }}
                        to="/new"
                        state={{ from: '/home' }}
                    />
                </SettingsSection>

                <SettingsSection title={t('AriaNg Settings')}>
                    <AriaNgSettingsMenu />
                </SettingsSection>

                <SettingsSection title={t('Settings')}>
                    <SettingsMenu />
                </SettingsSection>
            </section>
        </>
    );
}
