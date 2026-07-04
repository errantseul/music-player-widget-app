const { EventEmitter } = require('events');

class PlayerState extends EventEmitter {
  constructor() {
    super();
    this.queue = [];
    this.currentIndex = -1;
    this.status = 'stopped'; // 'playing' | 'paused' | 'stopped'
  }

  getPublicState() {
    return {
      queue: this.queue,
      currentIndex: this.currentIndex,
      status: this.status,
    };
  }

  getCurrentEntry() {
    return this.currentIndex >= 0 ? this.queue[this.currentIndex] : null;
  }

  enqueue(entries, { playImmediately = false } = {}) {
    const list = Array.isArray(entries) ? entries : [entries];
    const insertIndex = this.queue.length;
    this.queue.push(...list);
    if (playImmediately) {
      this.currentIndex = insertIndex;
      this.status = 'playing';
    } else if (this.currentIndex === -1) {
      this.currentIndex = 0;
    }
    this.emit('change');
    return list;
  }

  removeAt(index) {
    if (index < 0 || index >= this.queue.length) return;
    this.queue.splice(index, 1);
    if (index < this.currentIndex) {
      this.currentIndex -= 1;
    } else if (index === this.currentIndex) {
      if (this.currentIndex >= this.queue.length) {
        this.currentIndex = this.queue.length - 1;
      }
    }
    this.emit('change');
  }

  playIndex(index) {
    if (index < 0 || index >= this.queue.length) return;
    this.currentIndex = index;
    this.status = 'playing';
    this.emit('change');
  }

  next() {
    if (this.currentIndex < this.queue.length - 1) {
      this.currentIndex += 1;
      this.status = 'playing';
      this.emit('change');
    } else {
      this.status = 'stopped';
      this.emit('change');
    }
  }

  prev() {
    if (this.currentIndex > 0) {
      this.currentIndex -= 1;
      this.status = 'playing';
      this.emit('change');
    }
  }

  setStatus(status) {
    this.status = status;
    this.emit('change');
  }
}

module.exports = new PlayerState();
