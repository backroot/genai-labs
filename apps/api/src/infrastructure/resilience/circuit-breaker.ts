interface CircuitState {
  failures: number;
  openedAt?: number;
}

/**
 * 軽量サーキットブレーカー
 */
export class CircuitBreaker {
  private readonly states = new Map<string, CircuitState>();

  constructor(
    private readonly threshold = 5,
    private readonly coolDownMs = 30_000,
  ) {}

  public async execute<T>(key: string, operation: () => Promise<T>): Promise<T> {
    const state = this.states.get(key) ?? { failures: 0 };

    if (state.openedAt && Date.now() - state.openedAt < this.coolDownMs) {
      throw new Error(`Circuit open: ${key}`);
    }

    try {
      const result = await operation();
      this.states.set(key, { failures: 0 });
      return result;
    } catch (error) {
      const failures = state.failures + 1;
      this.states.set(key, {
        failures,
        openedAt: failures >= this.threshold ? Date.now() : state.openedAt,
      });
      throw error;
    }
  }
}
