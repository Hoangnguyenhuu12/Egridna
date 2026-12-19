// Egridna: the mascot's drawing and colors: two layers of brown quills and a
// tan face that tapers to the chin. Its eyes are in Hedgehog.tsx. The logo,
// favicon and app icons are made from this file too: after a change here run
// scripts/make-logo-svg.js and then scripts/make-favicons.js.

export const BROWN = '#ad5f27';
export const BROWN_BACK = '#98501e';
export const TAN = '#f7b56c';
// Eyes, nose and glasses: a little darker than the outer quills.
export const INK = '#753b14';

// Both layers of quills also need a stroke of their own color, this wide,
// which rounds their tips.
export const QUILL_STROKE = 24;

export const QUILLS_BACK =
    'M300 -48Q329 3 364 38Q417 7 491 21Q475 60 475 100Q537 99 594 146Q560 172 539 206Q594 235 618 303Q575 310 539 330Q571 381 557 452Q478 412 408 406Q300 466 192 406Q122 412 43 452Q29 381 61 330Q25 310 -18 303Q6 235 61 206Q40 172 6 146Q63 99 125 100Q125 60 109 21Q183 7 236 38Q271 3 300 -48Z';

export const QUILLS =
    'M300 8Q324 47 354 73Q397 52 456 66Q446 95 449 125Q496 128 541 168Q517 188 503 216Q543 241 560 297Q529 303 503 320Q300 518 97 320Q71 303 40 297Q57 241 97 216Q83 188 59 168Q104 128 151 125Q154 95 144 66Q203 52 246 73Q276 47 300 8Z';

// Fewer, wider quills, for the favicon only.
export const QUILLS_SMALL =
    'M300 -52Q338 7 383 50Q453 24 544 62Q518 104 509 152Q580 176 624 261Q576 277 538 308Q576 371 553 464Q478 412 408 406Q300 461 192 406Q122 412 47 464Q24 371 62 308Q24 277 -24 261Q20 176 91 152Q82 104 56 62Q147 24 217 50Q262 7 300 -52Z';

// The face and what is on it are drawn a little smaller than the quills.
export const FACE_TRANSFORM =
    'translate(300 290) scale(0.94) translate(-300 -290)';

export const FACE =
    'M300 190C258 142 104 150 104 284C104 356 146 394 196 432C226 454 262 462 300 462S374 454 404 432C454 394 496 356 496 284C496 150 342 142 300 190Z';
