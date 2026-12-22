import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { DETECTION_LOG_ROUTES } from './detection-log.routes';
import { DetectionLogApi } from './data/detection-log.api';
import { DetectionLogStore } from './state/detection-log.store';
import { DetectionLogPage } from './pages/detection-log-page';
import { AuthService } from '../../core/auth/auth.service';
import { DEFAULT_QUERY } from './state/log-rows';

@Component({ template: '' })
class OtherPage {}

describe('detection log routes', () => {
  beforeAll(() => {
    Element.prototype.scrollTo ??= () => undefined;
  });

  it('starts with a fresh query every time the user opens /log', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'log', children: DETECTION_LOG_ROUTES },
          { path: 'other', component: OtherPage },
        ]),
        {
          provide: AuthService,
          useValue: { isAgronomist: signal(true), currentUser: signal({ id: 'u1' }) },
        },
      ],
    });
    // The real API needs HttpClient; the route's instance is replaced with a stub.
    TestBed.overrideProvider(DetectionLogApi, {
      useValue: { load: () => of({ fields: [], detections: [], weeds: [] }) },
    });
    const harness = await RouterTestingHarness.create();

    const storeOf = () =>
      harness.fixture.debugElement
        .query((de) => de.componentInstance instanceof DetectionLogPage)
        .injector.get(DetectionLogStore);

    await harness.navigateByUrl('/log');
    storeOf().setText('wild');
    storeOf().highlight('r1');

    // e.g. logout and another user signing in: the app is not reloaded
    await harness.navigateByUrl('/other');
    await harness.navigateByUrl('/log');

    expect(storeOf().query()).toEqual(DEFAULT_QUERY);
    expect(storeOf().highlightedId()).toBeNull();
  });
});
