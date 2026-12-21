import { useEffect, useRef } from 'react';
import { onLanguage, renameReadyMade } from '../utils/readyMadeNames';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Setter = (update: (current: any) => any) => void;

/** Egridna: keeps ready-made names in these lists in the app language when it
 * changes, without loading the lists again. */
export const useReadyMadeNames = (...setters: Setter[]): void => {
    const latest = useRef(setters);
    latest.current = setters;
    useEffect(
        () =>
            onLanguage((language) =>
                latest.current.forEach((set) =>
                    set((current) => renameReadyMade(current, language))
                )
            ),
        []
    );
};
