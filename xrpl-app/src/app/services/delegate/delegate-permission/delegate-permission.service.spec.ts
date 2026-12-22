import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';
import { DelegatePermissionService } from './delegate-permission.service';

describe('DelegatePermissionService', () => {
     let service: DelegatePermissionService;
     let clientMock: any;

     const delegator = 'rDelegatorAddress';
     const delegate = 'rDelegateAddress';

     const mockAccountObjectsResponse = (objects: any[]) =>
          ({
               result: { account_objects: objects },
          }) as any;

     beforeEach(() => {
          clientMock = {
               request: jasmine.createSpy('request'),
          };

          TestBed.configureTestingModule({
               providers: [DelegatePermissionService],
          });

          service = TestBed.inject(DelegatePermissionService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('validate', () => {
          it('should return an error when the delegator has not delegated anything', async () => {
               clientMock.request.and.returnValue(Promise.resolve(mockAccountObjectsResponse([])));

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(result).toBe(`${delegator} has not delegated any permissions to ${delegate}.`);
          });

          it('should return an error when delegator delegated to a different delegate', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: 'rSomeOtherDelegate',
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(result).toBe(`${delegator} has not delegated any permissions to ${delegate}.`);
          });

          it('should return null when all required permissions are granted', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }, { Permission: { PermissionValue: 'TrustSet' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment', 'TrustSet']);

               expect(result).toBeNull();
          });

          it('should return null when required is empty', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, []);

               expect(result).toBeNull();
          });

          it('should return null when granted permissions are a superset of required', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }, { Permission: { PermissionValue: 'TrustSet' } }, { Permission: { PermissionValue: 'AccountSet' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(result).toBeNull();
          });

          it('should report missing permissions when delegate is missing some', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment', 'TrustSet', 'AccountSet']);

               expect(result).toBe(`${delegate} is missing delegated permission(s): TrustSet, AccountSet.`);
          });

          it('should report all required permissions when delegate has none of them', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['TrustSet', 'AccountSet']);

               expect(result).toBe(`${delegate} is missing delegated permission(s): TrustSet, AccountSet.`);
          });

          it('should handle a delegation object with no Permissions property', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(result).toBe(`${delegate} is missing delegated permission(s): Payment.`);
          });

          it('should handle account_objects being undefined', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve({
                         result: {},
                    } as any)
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(result).toBe(`${delegator} has not delegated any permissions to ${delegate}.`);
          });

          it('should request account_objects with validated ledger and type delegate', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
                              },
                         ])
                    )
               );

               await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment']);

               expect(clientMock.request).toHaveBeenCalledWith({
                    command: 'account_objects',
                    account: delegator,
                    type: 'delegate',
                    ledger_index: 'validated',
               });
          });

          it('should handle multiple delegations and pick the one matching the delegate', async () => {
               clientMock.request.and.returnValue(
                    Promise.resolve(
                         mockAccountObjectsResponse([
                              {
                                   Authorize: 'rOtherDelegate',
                                   Permissions: [{ Permission: { PermissionValue: 'Payment' } }],
                              },
                              {
                                   Authorize: delegate,
                                   Permissions: [{ Permission: { PermissionValue: 'TrustSet' } }],
                              },
                         ])
                    )
               );

               const result = await service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['TrustSet']);

               expect(result).toBeNull();
          });

          it('should propagate errors thrown by client.request', async () => {
               clientMock.request.and.returnValue(Promise.reject(new Error('Network error')));

               await expectAsync(service.validate(clientMock as unknown as xrpl.Client, delegator, delegate, ['Payment'])).toBeRejectedWithError('Network error');
          });
     });
});
