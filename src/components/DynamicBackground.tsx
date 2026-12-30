import React from 'react';

/**
 * Bright, crisp white winter canvas with delicate icy-blue stippled snowflake
 * silhouettes echoing the Marina Hackathon Winter 2027 event mark.
 */
const SnowflakeCluster: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 240 240"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {[0, 60, 120, 180, 240, 300].map((angle) => (
      <g key={angle} transform={`translate(120 120) rotate(${angle})`}>
        {[20, 34, 48, 62, 76, 90, 104].map((r, i) => (
          <circle
            key={`m-${i}`}
            cx={0}
            cy={-r}
            r={Math.max(1.8, 3.6 - i * 0.28)}
            fill="#8cd4f2"
          />
        ))}
        {[12, 24, 36].map((d, i) => (
          <React.Fragment key={`b1-${i}`}>
            <circle cx={-d * 0.78} cy={-48 - d * 0.62} r={Math.max(1.5, 2.6 - i * 0.3)} fill="#a7dff6" />
            <circle cx={d * 0.78} cy={-48 - d * 0.62} r={Math.max(1.5, 2.6 - i * 0.3)} fill="#a7dff6" />
          </React.Fragment>
        ))}
        {[10, 20].map((d, i) => (
          <React.Fragment key={`b2-${i}`}>
            <circle cx={-d * 0.78} cy={-80 - d * 0.62} r={Math.max(1.4, 2.2 - i * 0.3)} fill="#b6e5f8" />
            <circle cx={d * 0.78} cy={-80 - d * 0.62} r={Math.max(1.4, 2.2 - i * 0.3)} fill="#b6e5f8" />
          </React.Fragment>
        ))}
      </g>
    ))}
    <circle cx="120" cy="120" r="5" fill="#8cd4f2" />
  </svg>
);

export const DynamicBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-gradient-to-b from-[#f6fbff] via-white to-[#f6fbff]"
    >
      <SnowflakeCluster className="absolute -top-24 -left-24 w-[24rem] h-[24rem] opacity-40" />
      <SnowflakeCluster className="absolute -top-28 right-[-6rem] w-[26rem] h-[26rem] opacity-35 rotate-12" />
      <SnowflakeCluster className="absolute bottom-[-8rem] -left-20 w-[24rem] h-[24rem] opacity-30 -rotate-12" />
      <SnowflakeCluster className="absolute bottom-[-7rem] -right-20 w-[28rem] h-[28rem] opacity-35 rotate-45" />
    </div>
  );
};
