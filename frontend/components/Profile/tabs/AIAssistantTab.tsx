import React, { ChangeEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@heroicons/react/24/outline';
import {
    fetchAiProviderSettings,
    AiProviderSettings,
} from '../../../utils/aiAssistantService';
import Fold from '../../Shared/Fold';
import TrialLockNotice from '../../Billing/TrialLockNotice';
import { useTrialLock } from '../../../hooks/useTrialStatus';
import type { ProfileFormData, Features } from '../types';

type AiProviderField = 'ai_api_key' | 'ai_base_url' | 'ai_model';

interface AIAssistantTabProps {
    isActive: boolean;
    formData: ProfileFormData;
    onToggleAi: (field: keyof Features) => void;
    onAiProfileChange: (value: string) => void;
    onAiProviderFieldChange: (field: AiProviderField, value: string) => void;
    onClearAiApiKey: () => void;
    onLoadAiProviderSettings: (settings: AiProviderSettings) => void;
    hosted?: boolean;
}

const AIAssistantTab: React.FC<AIAssistantTabProps> = ({
    isActive,
    formData,
    onToggleAi,
    onAiProfileChange,
    onAiProviderFieldChange,
    onClearAiApiKey,
    onLoadAiProviderSettings,
}) => {
    const { t } = useTranslation();
    const [loaded, setLoaded] = useState(false);
    const hasFetched = useRef(false);

    useEffect(() => {
        if (!isActive || hasFetched.current) return;
        hasFetched.current = true;
        // Egridna: everyone brings their own key, hosted or not.
        fetchAiProviderSettings()
            .then((settings) => {
                if (settings) onLoadAiProviderSettings(settings);
            })
            .finally(() => setLoaded(true));
    }, [isActive, onLoadAiProviderSettings]);

    const aiLocked = useTrialLock('ai');

    if (!isActive) return null;

    const aiEnabled = Boolean(formData.features?.ai_assistant_enabled);
    const apiKeySet = Boolean(formData.ai_api_key_set);
    const apiKeyLast4 = formData.ai_api_key_last4;

    return (
        <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
                {t('profile.aiAssistantTab', 'AI Assistant')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {t(
                    'profile.aiAssistantTabDescription',
                    'Daily briefs, task insights, and project insights powered by any OpenAI-compatible model.'
                )}
            </p>

            <TrialLockNotice feature="ai" className="mb-6" />

            {/* Egridna: paste one key; the server works out the service,
                checks the key and turns the chat online. */}
            <div className="mb-8">
                <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                    {t('profile.aiKeySection', 'Your AI key')}
                </h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                    {t(
                        'profile.aiKeyDescription',
                        'Without a key the chat uses the offline assistant (common questions and simple commands). Paste a key from Google Gemini (free at aistudio.google.com), Groq, OpenRouter or OpenAI to turn on the full AI. How much you can use depends on your key’s plan.'
                    )}
                </p>
                <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mb-3 inline-block text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                    {t('profile.aiGetKey', 'Get a free Gemini key')} ↗
                </a>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t('profile.aiApiKey', 'API Key')}
                </label>
                {apiKeySet && formData.ai_api_key === undefined ? (
                    <div
                        className="flex items-center justify-between rounded-md border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 px-3 py-2"
                        data-testid="ai-key-saved"
                    >
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                            <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-500/15 dark:text-green-300">
                                {t('aiChat.online', 'Online')}
                            </span>
                            {formData.ai_provider || ''}
                            <span className="ml-2 font-mono">
                                ••••{apiKeyLast4 || ''}
                            </span>
                        </span>
                        <button
                            type="button"
                            onClick={onClearAiApiKey}
                            className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                        >
                            <XMarkIcon className="w-4 h-4" />
                            {t('profile.aiApiKeyClear', 'Clear')}
                        </button>
                    </div>
                ) : (
                    <input
                        type="password"
                        name="ai_api_key"
                        autoComplete="off"
                        value={formData.ai_api_key || ''}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            onAiProviderFieldChange('ai_api_key', e.target.value)
                        }
                        placeholder={
                            loaded
                                ? t(
                                      'profile.aiKeyPlaceholder',
                                      'Paste your key (AIza…, gsk_…, sk-or-…, sk-…)'
                                  )
                                : '…'
                        }
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                )}
                {formData.ai_api_key ? (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {t(
                            'profile.aiKeyCheckedOnSave',
                            'Press Save: the key is checked first, and a wrong key is not kept.'
                        )}
                    </p>
                ) : null}

                <div className="mt-4">
                    <Fold title={t('profile.aiAdvanced', 'Advanced')}>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                            {t(
                                'profile.aiAdvancedHint',
                                'Only for another OpenAI-compatible service or a different model. Leave empty to use what fits your key.'
                            )}
                        </p>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('profile.aiBaseUrl', 'Base URL')}
                                </label>
                                <input
                                    type="text"
                                    name="ai_base_url"
                                    value={formData.ai_base_url || ''}
                                    onChange={(
                                        e: ChangeEvent<HTMLInputElement>
                                    ) =>
                                        onAiProviderFieldChange(
                                            'ai_base_url',
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-mono text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('profile.aiModel', 'Model')}
                                </label>
                                <input
                                    type="text"
                                    name="ai_model"
                                    value={formData.ai_model || ''}
                                    onChange={(
                                        e: ChangeEvent<HTMLInputElement>
                                    ) =>
                                        onAiProviderFieldChange(
                                            'ai_model',
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-mono text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </Fold>
                </div>
            </div>

            {/* Enable toggle */}
            <div className="mb-8">
                <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-3">
                    {t('profile.aiEnableSection', 'Enable')}
                </h4>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between px-4 py-4">
                        <div className="pr-8">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {t(
                                    'profile.aiAssistantLabel',
                                    'AI Assistant (Insights)'
                                )}
                            </label>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {t(
                                    'profile.aiAssistantDescription',
                                    'Enable AI-powered daily briefs, task insights, and project insights.'
                                )}
                            </p>
                        </div>
                        <div
                            className={`relative inline-block w-12 h-6 flex-shrink-0 transition-colors duration-200 ease-in-out rounded-full cursor-pointer ${
                                aiEnabled
                                    ? 'bg-blue-500'
                                    : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                            onClick={() => {
                                // Turning it off still works on the trial.
                                if (aiLocked && !aiEnabled) return;
                                onToggleAi('ai_assistant_enabled');
                            }}
                        >
                            <span
                                className={`absolute left-0 top-0 bottom-0 m-1 w-4 h-4 transition-transform duration-200 ease-in-out transform bg-white rounded-full ${
                                    aiEnabled
                                        ? 'translate-x-6'
                                        : 'translate-x-0'
                                }`}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* About You */}
            <div>
                <h4 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                    {t('profile.aiProfileLabel', 'About You')}
                </h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                    {t(
                        'profile.aiProfileDescription',
                        'Optional context fed into the AI prompts: your role, field, or anything that helps personalise the briefs and insights (e.g. "Academic researcher focused on grant deadlines and grading cycles").'
                    )}
                </p>
                <textarea
                    name="ai_profile"
                    rows={10}
                    maxLength={500}
                    value={formData.ai_profile || ''}
                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                        onAiProfileChange(e.target.value)
                    }
                    placeholder={t(
                        'profile.aiProfilePlaceholder',
                        'e.g. Academic researcher. My work revolves around grant deadlines, paper reviews, and teaching cycles, not sprints or deploys.'
                    )}
                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 text-right">
                    {(formData.ai_profile || '').length} / 500
                </p>
            </div>
        </div>
    );
};

export default AIAssistantTab;
