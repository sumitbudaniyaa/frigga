import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ApplicationStats } from '../../../api/applications';
import { StatusTag } from '../../../components/ui';
import { STATUSES, STATUS_META, type ApplicationStatus } from '../../../lib/constants';
import styles from './VisualPipeline.module.css';

const TOTAL_SVG_HEIGHT = 288;
const ROW_HEIGHT = TOTAL_SVG_HEIGHT / STATUSES.length; // 48px per stage row
const TRUNK_HEIGHT = 120;
const TRUNK_TOP = (TOTAL_SVG_HEIGHT - TRUNK_HEIGHT) / 2; // 84px
const TRUNK_CENTER_Y = TOTAL_SVG_HEIGHT / 2; // 144px
const MIN_LEFT_SLICE = 8;

interface BranchGeometry {
  status: ApplicationStatus;
  count: number;
  percent: number;
  leftY0: number;
  leftY1: number;
  rightY0: number;
  rightY1: number;
  rowCenterY: number;
}

export interface VisualPipelineProps {
  stats: ApplicationStats;
}

function buildBranches(stats: ApplicationStats): BranchGeometry[] {
  const nonZero = STATUSES.filter((status) => stats.byStatus[status] > 0);
  const rawHeights = new Map<ApplicationStatus, number>();

  if (stats.total > 0 && nonZero.length > 0) {
    const tentative = nonZero.map((status) => ({
      status,
      raw: Math.max(MIN_LEFT_SLICE, (stats.byStatus[status] / stats.total) * TRUNK_HEIGHT),
    }));
    const rawSum = tentative.reduce((acc, item) => acc + item.raw, 0);
    for (const item of tentative) {
      rawHeights.set(item.status, (item.raw / rawSum) * TRUNK_HEIGHT);
    }
  }

  let cursorY = TRUNK_TOP;

  return STATUSES.map((status, index) => {
    const count = stats.byStatus[status];
    const percent = stats.total === 0 ? 0 : Math.round((count / stats.total) * 100);
    const rowCenterY = index * ROW_HEIGHT + ROW_HEIGHT / 2;
    const leftSlice = rawHeights.get(status) ?? 0;

    const leftY0 = leftSlice > 0 ? cursorY : TRUNK_CENTER_Y;
    const leftY1 = leftSlice > 0 ? cursorY + leftSlice : TRUNK_CENTER_Y;
    cursorY += leftSlice;

    const rightThickness =
      leftSlice > 0 ? Math.max(10, Math.round((leftSlice / TRUNK_HEIGHT) * 32)) : 0;
    const rightY0 = rowCenterY - rightThickness / 2;
    const rightY1 = rowCenterY + rightThickness / 2;

    return {
      status,
      count,
      percent,
      leftY0,
      leftY1,
      rightY0,
      rightY1,
      rowCenterY,
    };
  });
}

function buildRibbonPath(branch: BranchGeometry): string {
  const stemX = 24;
  const endX = 300;
  const c1X = 140;
  const c2X = 195;

  return [
    `M 0 ${branch.leftY0}`,
    `L ${stemX} ${branch.leftY0}`,
    `C ${c1X} ${branch.leftY0} ${c2X} ${branch.rightY0} ${endX} ${branch.rightY0}`,
    `L ${endX} ${branch.rightY1}`,
    `C ${c2X} ${branch.rightY1} ${c1X} ${branch.leftY1} ${stemX} ${branch.leftY1}`,
    `L 0 ${branch.leftY1}`,
    'Z',
  ].join(' ');
}

function buildGuidePath(branch: BranchGeometry): string {
  const stemX = 24;
  const endX = 300;
  const c1X = 140;
  const c2X = 195;
  return `M 0 ${TRUNK_CENTER_Y} L ${stemX} ${TRUNK_CENTER_Y} C ${c1X} ${TRUNK_CENTER_Y} ${c2X} ${branch.rowCenterY} ${endX} ${branch.rowCenterY}`;
}

export function VisualPipeline({ stats }: VisualPipelineProps) {
  const [hoveredStatus, setHoveredStatus] = useState<ApplicationStatus | null>(null);
  const branches = buildBranches(stats);

  const flowDescription = branches
    .map((branch) => `${STATUS_META[branch.status].label}: ${branch.count} (${branch.percent}%)`)
    .join(', ');

  return (
    <section aria-label="Visual pipeline" className={styles.panel}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.sectionTitle}>Pipeline flow</h2>
          <p className={styles.sectionSubtitle}>
            {hoveredStatus
              ? `${STATUS_META[hoveredStatus].label}: ${stats.byStatus[hoveredStatus]} of ${stats.total} (${
                  stats.total === 0
                    ? 0
                    : Math.round((stats.byStatus[hoveredStatus] / stats.total) * 100)
                }%)`
              : `${stats.total} total ${stats.total === 1 ? 'application' : 'applications'} splitting across stages`}
          </p>
        </div>

        <div className={styles.headerLinks}>
          <Link to="/board" className={styles.headerLink}>
            <span>Board</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/applications" className={styles.headerLink}>
            <span>List</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.scrollWrap}>
        <div className={styles.diagram}>
          {/* Single incoming trunk pipe representing all applications */}
          <div className={styles.sourceColumn}>
            <Link to="/applications" className={styles.sourcePipe}>
              <span className={styles.sourceCount}>{stats.total}</span>
              <span className={styles.sourceLabel}>Total</span>
            </Link>
          </div>

          {/* Dividing Sankey flow ribbons */}
          <div className={styles.flowColumn}>
            <svg
              className={styles.flowSvg}
              viewBox={`0 0 300 ${TOTAL_SVG_HEIGHT}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Pipeline flow from ${stats.total} total applications: ${flowDescription}`}
            >
              {branches.map((branch) => {
                const isMuted = hoveredStatus !== null && hoveredStatus !== branch.status;
                const isActive = hoveredStatus === branch.status;

                if (branch.count === 0) {
                  return (
                    <path
                      key={branch.status}
                      d={buildGuidePath(branch)}
                      fill="none"
                      stroke="var(--color-border-hover)"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      opacity={isMuted ? 0.25 : 0.7}
                    />
                  );
                }

                const meta = STATUS_META[branch.status];
                return (
                  <path
                    key={branch.status}
                    d={buildRibbonPath(branch)}
                    fill={meta.bg}
                    stroke={meta.text}
                    strokeOpacity={isActive ? 0.55 : 0.22}
                    strokeWidth={isActive ? 1.5 : 1}
                    opacity={isMuted ? 0.25 : isActive ? 1 : 0.88}
                    className={styles.ribbon}
                    onMouseEnter={() => setHoveredStatus(branch.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                  />
                );
              })}
            </svg>
          </div>

          {/* Stage endpoints dividing out of the trunk */}
          <div className={styles.targetsColumn}>
            {branches.map((branch) => {
              const meta = STATUS_META[branch.status];
              const isActive = hoveredStatus === branch.status;
              const isMuted = hoveredStatus !== null && hoveredStatus !== branch.status;

              return (
                <Link
                  key={branch.status}
                  to={`/applications?status=${branch.status}`}
                  className={`${styles.targetRow} ${isActive ? styles.targetRowActive : ''} ${
                    isMuted ? styles.targetRowMuted : ''
                  }`.trim()}
                  aria-label={`${meta.label}: ${branch.count} (${branch.percent}%)`}
                  onMouseEnter={() => setHoveredStatus(branch.status)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  onFocus={() => setHoveredStatus(branch.status)}
                  onBlur={() => setHoveredStatus(null)}
                >
                  <span
                    className={styles.targetCap}
                    style={{
                      backgroundColor: branch.count > 0 ? meta.text : 'var(--color-border-hover)',
                    }}
                    aria-hidden="true"
                  />
                  <span className={styles.targetContent}>
                    <StatusTag status={branch.status} />
                    <span className={styles.targetStats}>
                      <strong className={styles.targetCount}>{branch.count}</strong>
                      <span className={styles.targetPercent}>{branch.percent}%</span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>Applications by pipeline stage</caption>
        <thead>
          <tr>
            <th scope="col">Stage</th>
            <th scope="col">Count</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {branches.map((branch) => (
            <tr key={branch.status}>
              <td>{STATUS_META[branch.status].label}</td>
              <td>{branch.count}</td>
              <td>{branch.percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
