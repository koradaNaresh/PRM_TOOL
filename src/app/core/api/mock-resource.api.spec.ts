import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { MockResourceApi } from './mock-resource.api';
import { LoadingIndicatorService } from '../services/loading-indicator.service';

describe('MockResourceApi', () => {
  let api: MockResourceApi;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    api = TestBed.inject(MockResourceApi);
  });

  it('creates, lists, updates, and deletes local mock records', () => {
    const record = { id: 'TEST-1', name: 'Test record', status: 'Active' };
    api.create('test', record).subscribe(result => expect(result.data.id).toBe('TEST-1'));
    api.list('test').subscribe(result => expect(result.data).toHaveSize(1));
    api.update('test', 'TEST-1', { status: 'Reviewed' }).subscribe(result => expect(result.data?.status).toBe('Reviewed'));
    api.delete('test', 'TEST-1').subscribe(result => expect(result.data).toBeTrue());
  });

  it('keeps the loader active while mock data is pending', (done: DoneFn) => {
    localStorage.setItem('prm-data-test', JSON.stringify([]));
    const loading = TestBed.inject(LoadingIndicatorService);
    const response = jasmine.createSpy('response');

    api.list('test').subscribe(response);

    expect(loading.isLoading()).toBeTrue();
    setTimeout(() => {
      expect(loading.isLoading()).toBeFalse();
      expect(response).toHaveBeenCalled();
      done();
    }, 550);
  });
});
