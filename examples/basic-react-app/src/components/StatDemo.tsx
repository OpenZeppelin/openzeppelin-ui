import { Stat } from '@openzeppelin/ui-components';

import { DemoSection } from './DemoSection';

/** Demonstrates Stat: a note beside or under the value, and the unmeasured state. */
export function StatDemo(): React.ReactElement {
  return (
    <DemoSection
      title="Stat"
      description="A single figure with a label and an optional note beside or under it. With no value it shows a dash and a short reason instead of a made-up number."
      codeExample={`import { Stat } from '@openzeppelin/ui-components';

<Stat label="Total supply" value="1,250,000" note="USDX" />

// Note on the value's line
<Stat label="Holders" value="342" note="+12 this week" notePlacement="beside" />

// Nothing measured yet: a dash and a reason
<Stat label="Redemptions" />
<Stat label="Reserve ratio" unmeasuredReason="Waiting for the first audit" />`}
    >
      <div className="space-y-6">
        <div className="space-y-2" data-testid="stat-note-placement">
          <h3 className="text-lg font-medium">Note under or beside the value</h3>
          <div className="grid gap-6 rounded-lg border p-4 sm:grid-cols-3">
            <Stat label="Total supply" value="1,250,000" note="USDX" />
            <Stat label="Holders" value="342" note="+12 this week" notePlacement="beside" />
            <Stat label="Failed requests" value={0} note="last 24 hours" />
          </div>
        </div>

        <div className="space-y-2" data-testid="stat-unmeasured">
          <h3 className="text-lg font-medium">Unmeasured</h3>
          <div className="grid gap-6 rounded-lg border p-4 sm:grid-cols-3">
            <Stat label="Redemptions" note="last 30 days" />
            <Stat label="Reserve ratio" unmeasuredReason="Waiting for the first audit" />
            <Stat label="Settlement time" notePlacement="beside" />
          </div>
        </div>
      </div>
    </DemoSection>
  );
}
