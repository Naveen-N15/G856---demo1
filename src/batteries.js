/**
 * Phase 7: Dual Independent Battery System
 * Supplies energy for high-speed player dashing with configurable drain,
 * recharge, low-energy warnings, and automatic bank failover.
 */
export class DualBattery {
  constructor(options = {}) {
    this.drainRate = options.drainRate ?? 36;        // % per second while dashing
    this.rechargeRate = options.rechargeRate ?? 12;  // % per second while idle
    this.harvestBonus = options.harvestBonus ?? 8;   // extra %/s while harvesting
    this.minDashLevel = options.minDashLevel ?? 8;   // minimum % required to dash
    this.lowThreshold = options.lowThreshold ?? 25;  // low-energy warning %

    this.bat1 = 100;
    this.bat2 = 100;
    this.activeBank = 0; // 0 = none, 1 = BAT 1, 2 = BAT 2
    this.isDashing = false;
  }

  canDash() {
    return this.bat1 >= this.minDashLevel || this.bat2 >= this.minDashLevel;
  }

  isLow(level) {
    return level <= this.lowThreshold;
  }

  /**
   * Update battery drain/recharge and return whether dash is actively engaged.
   */
  update(dt, wantsDash, isMoving, isHarvesting) {
    this.isDashing = false;
    this.activeBank = 0;

    if (wantsDash && isMoving && this.canDash()) {
      this.isDashing = true;
      const drain = this.drainRate * dt;

      if (this.bat1 >= this.minDashLevel) {
        this.bat1 = Math.max(0, this.bat1 - drain);
        this.activeBank = 1;
      } else if (this.bat2 >= this.minDashLevel) {
        this.bat2 = Math.max(0, this.bat2 - drain);
        this.activeBank = 2;
      }
    } else {
      const rate = this.rechargeRate + (isHarvesting ? this.harvestBonus : 0);
      this.bat1 = Math.min(100, this.bat1 + rate * dt);
      this.bat2 = Math.min(100, this.bat2 + rate * dt);
    }

    return this.isDashing;
  }
}
