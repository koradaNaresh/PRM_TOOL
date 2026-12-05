import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { MockResourceApi } from './mock-resource.api';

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
});
