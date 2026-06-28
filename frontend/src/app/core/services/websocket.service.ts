import { Injectable, OnDestroy, inject } from '@angular/core';
import { Subject, Observable, timer, EMPTY } from 'rxjs';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { catchError, switchMap, tap, retryWhen, delayWhen } from 'rxjs/operators';
import { environment } from '@env/environment';
import { WsEvent } from '../models';

const RECONNECT_INTERVAL = 5_000;

@Injectable({ providedIn: 'root' })
export class WebSocketService implements OnDestroy {
  private socket$!: WebSocketSubject<WsEvent>;
  private messages$ = new Subject<WsEvent>();
  private connected = false;

  connect(): void {
    if (this.connected) return;

    this.socket$ = webSocket<WsEvent>({
      url: environment.wsUrl,
      openObserver: {
        next: () => {
          this.connected = true;
          console.debug('[WS] connected');
        },
      },
      closeObserver: {
        next: () => {
          this.connected = false;
          console.debug('[WS] disconnected');
        },
      },
    });

    this.socket$.pipe(
      retryWhen(errors =>
        errors.pipe(
          tap(() => console.debug('[WS] reconnecting...')),
          delayWhen(() => timer(RECONNECT_INTERVAL))
        )
      ),
      catchError(() => EMPTY)
    ).subscribe(msg => this.messages$.next(msg));
  }

  disconnect(): void {
    this.socket$?.complete();
    this.connected = false;
  }

  /** Subscribe to a project room to receive real-time events. */
  joinRoom(projectId: string): void {
    this.socket$?.next({ action: 'join', room: projectId } as any);
  }

  leaveRoom(projectId: string): void {
    this.socket$?.next({ action: 'leave', room: projectId } as any);
  }

  /** Observable of all incoming events (filtered by caller). */
  on<T = unknown>(eventType?: string): Observable<WsEvent<T>> {
    return new Observable(observer => {
      const sub = this.messages$.subscribe(msg => {
        if (!eventType || msg.event === eventType) {
          observer.next(msg as WsEvent<T>);
        }
      });
      return () => sub.unsubscribe();
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.messages$.complete();
  }
}
