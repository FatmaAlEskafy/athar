import { Component, computed, input, output } from '@angular/core';
import { EGYPT_GOVERNORATES, EGYPT_MAP_VIEWBOX } from '../../core/egypt-map';
import { GovernorateInsight } from '../../core/models/report.models';

/**
 * The governorate map: every governorate shaded by how many reports it has.
 * Governorate level only, so the map never shows where a child was last seen.
 */
@Component({
  selector: 'app-governorate-map',
  imports: [],
  templateUrl: './governorate-map.html'
})
export class GovernorateMap {
  readonly counts = input<GovernorateInsight[]>([]);
  readonly selected = input<string | null>(null);
  readonly picked = output<string | null>();

  protected readonly shapes = EGYPT_GOVERNORATES;
  protected readonly viewBox = EGYPT_MAP_VIEWBOX;

  private readonly byName = computed(() => {
    const map = new Map<string, number>();

    for (const row of this.counts()) {
      map.set(row.governorate, row.total);
    }

    return map;
  });

  protected readonly busiest = computed(() => Math.max(1, ...this.counts().map((row) => row.total)));

  protected count(name: string): number {
    return this.byName().get(name) ?? 0;
  }

  /** Five shades: none, then four steps from the quietest to the busiest governorate. */
  protected level(name: string): number {
    const total = this.count(name);

    if (total === 0) {
      return 0;
    }

    return Math.min(4, Math.ceil((total / this.busiest()) * 4));
  }

  protected label(name: string): string {
    const total = this.count(name);

    if (total === 0) {
      return `${name}: لا بلاغات`;
    }

    return `${name}: ${total === 1 ? 'بلاغ واحد' : total === 2 ? 'بلاغان' : total + ' بلاغات'}`;
  }

  protected isSelected(name: string): boolean {
    return this.selected() === name;
  }

  /** Clicking the selected governorate again clears the filter. */
  protected pick(name: string): void {
    this.picked.emit(this.isSelected(name) ? null : name);
  }

  protected onKey(event: KeyboardEvent, name: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.pick(name);
    }
  }
}
