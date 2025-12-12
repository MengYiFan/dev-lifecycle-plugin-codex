"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LifecycleStore = void 0;
const constants_1 = require("../utils/constants");
const STORAGE_KEY = 'klLifecycleStore';
class LifecycleStore {
    constructor(memento) {
        this.memento = memento;
    }
    getLifecycle(branch) {
        const store = this.memento.get(STORAGE_KEY, {});
        if (store[branch]) {
            return store[branch];
        }
        const initialStatus = constants_1.LIFECYCLE_STAGES.reduce((acc, stage, index) => {
            acc[stage.key] = index === 0 ? 'pending' : 'locked';
            return acc;
        }, {});
        const fresh = {
            status: initialStatus,
            radio: {},
            currentStage: constants_1.LIFECYCLE_STAGES[0].key,
            locked: false
        };
        return fresh;
    }
    setLifecycle(branch, data) {
        const store = this.memento.get(STORAGE_KEY, {});
        store[branch] = data;
        this.memento.update(STORAGE_KEY, store);
    }
    resetBranch(branch) {
        const store = this.memento.get(STORAGE_KEY, {});
        delete store[branch];
        this.memento.update(STORAGE_KEY, store);
    }
    advance(branch, target) {
        const data = this.getLifecycle(branch);
        if (data.locked) {
            return data;
        }
        const currentIndex = constants_1.LIFECYCLE_STAGES.findIndex((s) => s.key === data.currentStage);
        const targetIndex = constants_1.LIFECYCLE_STAGES.findIndex((s) => s.key === target);
        if (targetIndex !== currentIndex) {
            throw new Error('E003');
        }
        data.status[target] = 'done';
        if (targetIndex + 1 < constants_1.LIFECYCLE_STAGES.length) {
            const next = constants_1.LIFECYCLE_STAGES[targetIndex + 1];
            data.status[next.key] = 'pending';
            data.currentStage = next.key;
        }
        else {
            data.locked = true;
        }
        this.setLifecycle(branch, data);
        return data;
    }
    updateField(branch, field, value) {
        const data = this.getLifecycle(branch);
        if (data.locked) {
            return data;
        }
        if (field === 'meegle' && typeof value === 'string') {
            data.meegle = Number(value);
        }
        else {
            // @ts-expect-error dynamic assignment
            data[field] = value;
        }
        this.setLifecycle(branch, data);
        return data;
    }
    updateRadio(branch, key, value) {
        const data = this.getLifecycle(branch);
        if (data.locked) {
            return data;
        }
        data.radio[key] = value;
        this.setLifecycle(branch, data);
        return data;
    }
}
exports.LifecycleStore = LifecycleStore;
//# sourceMappingURL=lifecycleStore.js.map