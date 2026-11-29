const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ secure = true, supported = true } = {}) {
    const slots = [];
    let cursor = 0;
    const requests = [];
    const cleanups = [];
    let effectRegistered = false;
    class PositionError extends Error {
        constructor(code) {
            super('Geolocation error');
            this.code = code;
        }
    }
    const react = {
        useState(initial) {
            const index = cursor++;

            if (!(index in slots)) {
                slots[index] = initial;
            }

            return [
                slots[index],
                (value) => {
                    slots[index] =
                        typeof value === 'function'
                            ? value(slots[index])
                            : value;
                },
            ];
        },
        useRef(initial) {
            const index = cursor++;

            if (!(index in slots)) {
                slots[index] = { current: initial };
            }

            return slots[index];
        },
        useEffect(callback) {
            if (!effectRegistered) {
                effectRegistered = true;
                const cleanup = callback();

                if (cleanup) {
                    cleanups.push(cleanup);
                }
            }
        },
    };
    const geolocation = {
        getCurrentPosition(success, error, options) {
            requests.push({ success, error, options });
        },
    };
    const source = fs.readFileSync(
        'resources/js/hooks/use-live-location.ts',
        'utf8',
    );
    const compiled = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    const context = {
        exports: {},
        require: () => react,
        window: { isSecureContext: secure },
        navigator: supported ? { geolocation } : {},
        Number,
        PositionError,
        GeolocationPositionError: PositionError,
    };
    vm.runInNewContext(compiled, context);
    const render = () => {
        cursor = 0;

        return context.exports.useLiveLocation();
    };

    return { render, requests, PositionError, cleanups };
}

const fix = (latitude = 14.5995, longitude = 120.9842, accuracy = 8) => ({
    coords: { latitude, longitude, accuracy },
    timestamp: Date.now(),
});

test('dashboard load does not request or watch location; check-in requests one fresh fix', async () => {
    const app = setup();
    assert.equal(app.render().position, null);
    assert.equal(app.render().tracking, false);
    assert.equal(app.requests.length, 0);

    const pending = app.render().requestLocation();
    assert.equal(app.requests.length, 1);
    assert.equal(
        JSON.stringify(app.requests[0].options),
        JSON.stringify({
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0,
        }),
    );
    app.requests[0].success(fix());
    const result = await pending;
    assert.equal(result.latitude, 14.5995);
    assert.equal(result.accuracy, 8);
    assert.equal(app.render().tracking, false);
});

test('permission and unavailable errors report a QR fallback and no location', async () => {
    for (const [code, message] of [
        [1, /permission was denied/i],
        [2, /unavailable/i],
        [3, /timed out/i],
    ]) {
        const app = setup();
        const pending = app.render().requestLocation();
        app.requests[0].error(new app.PositionError(code));
        assert.equal(await pending, null);
        assert.equal(app.render().position, null);
        assert.match(app.render().gpsError, message);
    }
});

test('insecure and unsupported contexts do not request a location', async () => {
    for (const options of [{ secure: false }, { supported: false }]) {
        const app = setup(options);
        assert.equal(await app.render().requestLocation(), null);
        assert.equal(app.requests.length, 0);
        assert.ok(app.render().gpsError);
    }
});

test('invalid fixes are rejected', async () => {
    const app = setup();
    const pending = app.render().requestLocation();
    app.requests[0].success(fix(91));
    assert.equal(await pending, null);
    assert.equal(app.render().position, null);
    assert.match(app.render().gpsError, /invalid location/i);
});

test('clearing a pending location request ignores its late fix', async () => {
    const app = setup();
    const pending = app.render().requestLocation();
    app.render().clearLocation();
    app.requests[0].success(fix());
    assert.equal(await pending, null);
    assert.equal(app.render().position, null);
});
