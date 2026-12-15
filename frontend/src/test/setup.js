
import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';

import { afterEach, vi } from 'vitest';

// ========================================
// MOCK WINDOW.MATCHMEDIA
// ========================================

Object.defineProperty(window, 'matchMedia', {

    writable: true,

    configurable: true,

    value: vi.fn().mockImplementation(query => ({

        matches: false,

        media: query,

        onchange: null,

        addListener: vi.fn(),

        removeListener: vi.fn(),

        addEventListener: vi.fn(),

        removeEventListener: vi.fn(),

        dispatchEvent: vi.fn()

    }))

});

// ========================================
// HTML DIALOG SUPPORT
// ========================================

const dialogPrototype =
    window.HTMLDialogElement.prototype;

// MOCK SHOW MODAL
if (typeof dialogPrototype.showModal !== 'function') {

    Object.defineProperty(
        dialogPrototype,
        'showModal',
        {
            configurable: true,
            writable: true,

            value: function () {

                this.setAttribute('open', '');

            }
        }
    );

}

// MOCK SHOW
if (typeof dialogPrototype.show !== 'function') {

    Object.defineProperty(
        dialogPrototype,
        'show',
        {
            configurable: true,
            writable: true,

            value: function () {

                this.setAttribute('open', '');

            }
        }
    );

}

// MOCK CLOSE
if (typeof dialogPrototype.close !== 'function') {

    Object.defineProperty(
        dialogPrototype,
        'close',
        {
            configurable: true,
            writable: true,

            value: function (returnValue) {

                if (!this.open) {
                    return;
                }

                if (returnValue !== undefined) {

                    this.returnValue =
                        String(returnValue);

                }

                this.removeAttribute('open');

                this.dispatchEvent(
                    new window.Event('close')
                );

            }
        }
    );

}

// ========================================
// CLEANUP AFTER EVERY TEST
// ========================================

afterEach(() => {

    cleanup();

});
