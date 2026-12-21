/**
 * Simple In-Memory Rate Limiter
 * Note: In a production serverless environment, use Redis (e.g., Upstash) for persistence.
 */

const rateLimitMap = new Map<string, { count: number, resetTime: number }>();

export interface RateLimitOptions {
    limit: number;      // Maximum requests
    windowMs: number;   // Time window in milliseconds
}

/**
 * Check if a request from a specific identifier (e.g., IP) should be rate limited
 * @returns { success: boolean, remaining: number, reset: number }
 */
export function rateLimit(identifier: string, options: RateLimitOptions) {
    const now = Date.now();
    const current = rateLimitMap.get(identifier);

    // If identifier not found or window expired, reset
    if (!current || now > current.resetTime) {
        const newState = { count: 1, resetTime: now + options.windowMs };
        rateLimitMap.set(identifier, newState);
        return {
            success: true,
            remaining: options.limit - 1,
            reset: newState.resetTime
        };
    }

    // Increment count
    current.count += 1;

    if (current.count > options.limit) {
        return {
            success: false,
            remaining: 0,
            reset: current.resetTime
        };
    }

    return {
        success: true,
        remaining: options.limit - current.count,
        reset: current.resetTime
    };
}
