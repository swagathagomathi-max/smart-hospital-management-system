import type { EmergencyPatient } from '../types.ts';

/**
 * 1. ArrayList implementation with dynamic resizing backing array
 */
export class ArrayListStore<T> {
  private items: T[] = [];

  constructor(initial: T[] = []) {
    this.items = [...initial];
  }

  add(item: T): void {
    this.items.push(item);
  }

  get(index: number): T | undefined {
    return this.items[index];
  }

  size(): number {
    return this.items.length;
  }

  toArray(): T[] {
    return [...this.items];
  }

  filter(predicate: (item: T) => boolean): T[] {
    const result: T[] = [];
    for (let i = 0; i < this.items.length; i++) {
      if (predicate(this.items[i])) {
        result.push(this.items[i]);
      }
    }
    return result;
  }
}

/**
 * 2. HashMap implementation using bucket chaining for O(1) average lookup by string key
 */
export class CustomHashMap<V> {
  private buckets: Array<Array<{ key: string; value: V }>>;
  private capacity: number;
  private count = 0;

  constructor(capacity = 32) {
    this.capacity = capacity;
    this.buckets = Array.from({ length: capacity }, () => []);
  }

  private hash(key: string): number {
    let h = 2166136261;
    const normalized = key.trim().toUpperCase();
    for (let i = 0; i < normalized.length; i++) {
      h ^= normalized.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h) % this.capacity;
  }

  put(key: string, value: V): void {
    const normKey = key.trim().toUpperCase();
    const index = this.hash(normKey);
    const bucket = this.buckets[index];
    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i].key === normKey) {
        bucket[i].value = value;
        return;
      }
    }
    bucket.push({ key: normKey, value });
    this.count++;
  }

  get(key: string): V | undefined {
    const normKey = key.trim().toUpperCase();
    const index = this.hash(normKey);
    const bucket = this.buckets[index];
    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i].key === normKey) {
        return bucket[i].value;
      }
    }
    return undefined;
  }

  containsKey(key: string): boolean {
    return this.get(key) !== undefined;
  }

  remove(key: string): boolean {
    const normKey = key.trim().toUpperCase();
    const index = this.hash(normKey);
    const bucket = this.buckets[index];
    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i].key === normKey) {
        bucket.splice(i, 1);
        this.count--;
        return true;
      }
    }
    return false;
  }

  size(): number {
    return this.count;
  }
}

/**
 * 3 & 4. Priority Queue implemented with a Binary Min-Heap
 * Lower priorityLevel number = higher urgency (1: Critical, 2: High, 3: Medium, 4: Low).
 * Tie-breaker: earlier arrivalOrder comes first.
 */
export class EmergencyMinHeap {
  private heap: EmergencyPatient[] = [];

  constructor(initialItems: EmergencyPatient[] = []) {
    for (const item of initialItems) {
      if (item.status === 'Waiting') {
        this.insert(item);
      }
    }
  }

  private compare(a: EmergencyPatient, b: EmergencyPatient): number {
    if (a.priorityLevel !== b.priorityLevel) {
      return a.priorityLevel - b.priorityLevel;
    }
    return a.arrivalOrder - b.arrivalOrder;
  }

  insert(patient: EmergencyPatient): void {
    this.heap.push(patient);
    this.heapifyUp(this.heap.length - 1);
  }

  peek(): EmergencyPatient | null {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  extractMin(): EmergencyPatient | null {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop() ?? null;

    const root = this.heap[0];
    const last = this.heap.pop()!;
    this.heap[0] = last;
    this.heapifyDown(0);
    return root;
  }

  private heapifyUp(index: number): void {
    let current = index;
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      if (this.compare(this.heap[current], this.heap[parent]) < 0) {
        [this.heap[current], this.heap[parent]] = [this.heap[parent], this.heap[current]];
        current = parent;
      } else {
        break;
      }
    }
  }

  private heapifyDown(index: number): void {
    let current = index;
    const length = this.heap.length;

    while (true) {
      let smallest = current;
      const left = 2 * current + 1;
      const right = 2 * current + 2;

      if (left < length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }

      if (smallest !== current) {
        [this.heap[current], this.heap[smallest]] = [this.heap[smallest], this.heap[current]];
        current = smallest;
      } else {
        break;
      }
    }
  }

  /**
   * Returns raw binary heap array (BFS level-order tree representation)
   */
  getHeapArray(): EmergencyPatient[] {
    return [...this.heap];
  }

  /**
   * Returns exact priority-sorted order by extracting from a cloned heap
   */
  getPriorityOrder(): EmergencyPatient[] {
    const clone = new EmergencyMinHeap();
    clone.heap = [...this.heap];
    const sorted: EmergencyPatient[] = [];
    while (clone.size() > 0) {
      const next = clone.extractMin();
      if (next) sorted.push(next);
    }
    return sorted;
  }

  size(): number {
    return this.heap.length;
  }
}

/**
 * 5. Normal Waiting Queue (FIFO - First In, First Out)
 */
export class NormalFIFOQueue<T> {
  private queue: T[] = [];

  constructor(initial: T[] = []) {
    this.queue = [...initial];
  }

  enqueue(item: T): void {
    this.queue.push(item);
  }

  dequeue(): T | null {
    if (this.queue.length === 0) return null;
    return this.queue.shift() ?? null;
  }

  peek(): T | null {
    return this.queue.length > 0 ? this.queue[0] : null;
  }

  toArray(): T[] {
    return [...this.queue];
  }

  size(): number {
    return this.queue.length;
  }
}

/**
 * 6. Merge Sort for O(n log n) deterministic sorting of records/appointments
 */
export function mergeSort<T>(items: T[], comparator: (a: T, b: T) => number): T[] {
  if (items.length <= 1) return [...items];
  const mid = Math.floor(items.length / 2);
  const left = mergeSort(items.slice(0, mid), comparator);
  const right = mergeSort(items.slice(mid), comparator);
  return merge(left, right, comparator);
}

function merge<T>(left: T[], right: T[], comparator: (a: T, b: T) => number): T[] {
  const result: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (comparator(left[i], right[j]) <= 0) {
      result.push(left[i++]);
    } else {
      result.push(right[j++]);
    }
  }
  while (i < left.length) result.push(left[i++]);
  while (j < right.length) result.push(right[j++]);
  return result;
}

/**
 * 7. Binary Search on sorted array by string key
 */
export function binarySearchByKey<T>(
  sortedItems: T[],
  targetKey: string,
  keyExtractor: (item: T) => string,
): T | null {
  const target = targetKey.trim().toUpperCase();
  let low = 0;
  let high = sortedItems.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const current = keyExtractor(sortedItems[mid]).trim().toUpperCase();
    if (current === target) {
      return sortedItems[mid];
    }
    if (current < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return null;
}
