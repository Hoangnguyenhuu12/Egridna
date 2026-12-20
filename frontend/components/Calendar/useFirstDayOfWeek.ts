import { useEffect, useState } from 'react';
import {
    getFirstDayOfWeek,
    getLocaleFirstDayOfWeek,
} from '../../utils/profileService';

type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** The day weeks start on: the user's choice, or their locale's. */
export const useFirstDayOfWeek = (): Day => {
    const [day, setDay] = useState(1);
    useEffect(() => {
        getFirstDayOfWeek()
            .then(setDay)
            .catch(() => setDay(getLocaleFirstDayOfWeek(navigator.language)));
    }, []);
    return day as Day;
};
