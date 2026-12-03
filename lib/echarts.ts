/* The only ECharts entry point (PROMPT.md §5). Named imports from the
   sub-packages, registered once, so the bundler can drop every chart and
   component the Telemetry section does not use. Telemetry loads this module
   with a dynamic import; importing the sub-packages dynamically instead
   pulls in all of them. */
import { BarChart, LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, MarkAreaComponent, TooltipComponent } from "echarts/components";
import { init, use as register } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";

register([LineChart, BarChart, GridComponent, MarkAreaComponent, TooltipComponent, AriaComponent, SVGRenderer]);

export { init };
