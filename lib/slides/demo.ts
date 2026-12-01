import demoReport from "@/fixtures/report/demo-report.json";

/** The committed demo report's address. `?demo=1` renders it with no network call. */
export const DEMO_ADDRESS: string = demoReport.address;
export const DEMO_HREF = `/w/${DEMO_ADDRESS}?demo=1`;
