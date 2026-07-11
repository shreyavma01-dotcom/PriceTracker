import { info, warn } from "./Logger.js";

class RetryManager {
  constructor() {
    this.attempts = {};
    this.failedUrls = {};
    this.successfulKeys = new Set();
    this.maxRetries = 3;
  }

  recordSuccess(key) {
    this.successfulKeys.add(key);
  }

  recordFailure(url, store, keyword, reason) {
    const id = `${store}|${url}`;
    if (!this.failedUrls[id]) {
      this.failedUrls[id] = { url, store, keyword, reason, attempts: 0 };
    }
    this.failedUrls[id].attempts++;
    this.failedUrls[id].reason = reason;
    warn("RETRY", `Failed: ${id} (attempt ${this.failedUrls[id].attempts}): ${reason}`);
  }

  getRetryable() {
    return Object.values(this.failedUrls).filter(f => f.attempts < this.maxRetries);
  }

  hasReachedTarget(targetCount) {
    return this.successfulKeys.size >= targetCount;
  }

  getSummary() {
    const retryable = this.getRetryable();
    return {
      successful: this.successfulKeys.size,
      failed: Object.keys(this.failedUrls).length,
      retryable: retryable.length,
      exhausted: Object.values(this.failedUrls).filter(f => f.attempts >= this.maxRetries).length,
    };
  }

  reset() {
    this.attempts = {};
    this.failedUrls = {};
    this.successfulKeys = new Set();
  }
}

export { RetryManager };
