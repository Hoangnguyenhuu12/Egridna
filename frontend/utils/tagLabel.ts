import i18n from 'i18next';

// Egridna: the two system tags keep their stored names, since 'someday' drives
// the Today rules and quick capture still types #someday and #today, but they
// read as far and near goals wherever a tag is shown.
const SYSTEM_TAG_LABELS: Record<string, [string, string]> = {
    someday: ['tags.systemLabel.someday', 'Long-term goal'],
    today: ['tags.systemLabel.today', 'Near-term goal'],
};

export const tagLabel = (name: string): string => {
    const entry = SYSTEM_TAG_LABELS[(name || '').toLowerCase()];
    return entry ? i18n.t(entry[0], entry[1]) : name;
};
