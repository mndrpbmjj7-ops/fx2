export type PolicyChartPoint = { date: string; rate: number; label: string };

/** Places each policy decision on its decision date or the next available market session. */
export function getPolicyEventMarkers(points: PolicyChartPoint[], eventDates: string[]) {
  const startDate = points.at(0)?.date.slice(0, 10);
  const endDate = points.at(-1)?.date.slice(0, 10);
  if (!startDate || !endDate) return [];
  return eventDates.flatMap(eventDate => {
    if (eventDate < startDate || eventDate > endDate) return [];
    const nextMarketPoint = points.find(point => point.date.slice(0, 10) >= eventDate);
    return nextMarketPoint ? [{ ...nextMarketPoint, eventDate }] : [];
  }).filter((marker, index, markers) => markers.findIndex(candidate => candidate.date === marker.date) === index);
}
