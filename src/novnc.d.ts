declare module "@novnc/novnc" {
  export default class RFB {
    constructor(target: HTMLElement, socket: WebSocket);
    scaleViewport: boolean;
    disconnect(): void;
  }
}
