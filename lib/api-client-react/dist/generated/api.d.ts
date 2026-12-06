import type { DataTag, DefinedInitialDataOptions, DefinedUseQueryResult, QueryClient, QueryKey, UndefinedInitialDataOptions, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { Error, HealthStatus, OwnerStatus, Promotion, PromotionInput, PromotionUpdate, WalletResponse } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getHealthCheckUrl: () => string;
/**
 * Returns server health status
 * @summary Health check
 */
export declare const healthCheck: (options?: Parameters<typeof customFetch>[1]) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof healthCheck>>, TError, Awaited<ReturnType<typeof healthCheck>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof healthCheck>>, TError, Awaited<ReturnType<typeof healthCheck>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetWalletUrl: () => string;
/**
 * @summary Get or initialize the signed-in user's wallet
 */
export declare const getWallet: (options?: Parameters<typeof customFetch>[1]) => Promise<WalletResponse>;
export declare const getGetWalletQueryKey: () => readonly ["/api/wallet"];
export declare const getGetWalletQueryOptions: <TData = Awaited<ReturnType<typeof getWallet>>, TError = ErrorType<Error>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getWallet>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getWallet>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetWalletQueryResult = NonNullable<Awaited<ReturnType<typeof getWallet>>>;
export type GetWalletQueryError = ErrorType<Error>;
export declare function useGetWallet<TData = Awaited<ReturnType<typeof getWallet>>, TError = ErrorType<Error>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getWallet>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getWallet>>, TError, Awaited<ReturnType<typeof getWallet>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetWallet<TData = Awaited<ReturnType<typeof getWallet>>, TError = ErrorType<Error>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getWallet>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getWallet>>, TError, Awaited<ReturnType<typeof getWallet>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetWallet<TData = Awaited<ReturnType<typeof getWallet>>, TError = ErrorType<Error>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getWallet>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListPromotionsUrl: () => string;
/**
 * @summary List active customer promotions
 */
export declare const listPromotions: (options?: Parameters<typeof customFetch>[1]) => Promise<Promotion[]>;
export declare const getListPromotionsQueryKey: () => readonly ["/api/promotions"];
export declare const getListPromotionsQueryOptions: <TData = Awaited<ReturnType<typeof listPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPromotions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listPromotions>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListPromotionsQueryResult = NonNullable<Awaited<ReturnType<typeof listPromotions>>>;
export type ListPromotionsQueryError = ErrorType<unknown>;
export declare function useListPromotions<TData = Awaited<ReturnType<typeof listPromotions>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPromotions>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listPromotions>>, TError, Awaited<ReturnType<typeof listPromotions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPromotions<TData = Awaited<ReturnType<typeof listPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPromotions>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listPromotions>>, TError, Awaited<ReturnType<typeof listPromotions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPromotions<TData = Awaited<ReturnType<typeof listPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPromotions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetOwnerStatusUrl: () => string;
/**
 * @summary Check whether the signed-in user is the owner
 */
export declare const getOwnerStatus: (options?: Parameters<typeof customFetch>[1]) => Promise<OwnerStatus>;
export declare const getGetOwnerStatusQueryKey: () => readonly ["/api/owner/status"];
export declare const getGetOwnerStatusQueryOptions: <TData = Awaited<ReturnType<typeof getOwnerStatus>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetOwnerStatusQueryResult = NonNullable<Awaited<ReturnType<typeof getOwnerStatus>>>;
export type GetOwnerStatusQueryError = ErrorType<unknown>;
export declare function useGetOwnerStatus<TData = Awaited<ReturnType<typeof getOwnerStatus>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, Awaited<ReturnType<typeof getOwnerStatus>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetOwnerStatus<TData = Awaited<ReturnType<typeof getOwnerStatus>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, Awaited<ReturnType<typeof getOwnerStatus>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetOwnerStatus<TData = Awaited<ReturnType<typeof getOwnerStatus>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnerStatus>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListOwnerPromotionsUrl: () => string;
/**
 * @summary List promotions for the owner
 */
export declare const listOwnerPromotions: (options?: Parameters<typeof customFetch>[1]) => Promise<Promotion[]>;
export declare const getListOwnerPromotionsQueryKey: () => readonly ["/api/owner/promotions"];
export declare const getListOwnerPromotionsQueryOptions: <TData = Awaited<ReturnType<typeof listOwnerPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListOwnerPromotionsQueryResult = NonNullable<Awaited<ReturnType<typeof listOwnerPromotions>>>;
export type ListOwnerPromotionsQueryError = ErrorType<unknown>;
export declare function useListOwnerPromotions<TData = Awaited<ReturnType<typeof listOwnerPromotions>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, Awaited<ReturnType<typeof listOwnerPromotions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListOwnerPromotions<TData = Awaited<ReturnType<typeof listOwnerPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, Awaited<ReturnType<typeof listOwnerPromotions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListOwnerPromotions<TData = Awaited<ReturnType<typeof listOwnerPromotions>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listOwnerPromotions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateOwnerPromotionUrl: () => string;
/**
 * @summary Create a promotion
 */
export declare const createOwnerPromotion: (promotionInput: PromotionInput, options?: Parameters<typeof customFetch>[1]) => Promise<Promotion>;
export declare const getCreateOwnerPromotionMutationKey: () => readonly ["createOwnerPromotion"];
export declare const getCreateOwnerPromotionMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createOwnerPromotion>>, TError, CreateOwnerPromotionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createOwnerPromotion>>, TError, CreateOwnerPromotionMutationVariables, TContext>;
export type CreateOwnerPromotionMutationResult = NonNullable<Awaited<ReturnType<typeof createOwnerPromotion>>>;
export type CreateOwnerPromotionMutationBody = BodyType<PromotionInput>;
export type CreateOwnerPromotionMutationError = ErrorType<unknown>;
export type CreateOwnerPromotionMutationVariables = {
    data: BodyType<PromotionInput>;
};
/**
* @summary Create a promotion
*/
export declare const useCreateOwnerPromotion: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createOwnerPromotion>>, TError, CreateOwnerPromotionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createOwnerPromotion>>, TError, CreateOwnerPromotionMutationVariables, TContext>;
export declare const getUpdateOwnerPromotionUrl: (id: string) => string;
/**
 * @summary Edit promotion details or status
 */
export declare const updateOwnerPromotion: (id: string, promotionUpdate: PromotionUpdate, options?: Parameters<typeof customFetch>[1]) => Promise<Promotion>;
export declare const getUpdateOwnerPromotionMutationKey: () => readonly ["updateOwnerPromotion"];
export declare const getUpdateOwnerPromotionMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateOwnerPromotion>>, TError, UpdateOwnerPromotionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateOwnerPromotion>>, TError, UpdateOwnerPromotionMutationVariables, TContext>;
export type UpdateOwnerPromotionMutationResult = NonNullable<Awaited<ReturnType<typeof updateOwnerPromotion>>>;
export type UpdateOwnerPromotionMutationBody = BodyType<PromotionUpdate>;
export type UpdateOwnerPromotionMutationError = ErrorType<unknown>;
export type UpdateOwnerPromotionMutationVariables = {
    id: string;
    data: BodyType<PromotionUpdate>;
};
/**
* @summary Edit promotion details or status
*/
export declare const useUpdateOwnerPromotion: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateOwnerPromotion>>, TError, UpdateOwnerPromotionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateOwnerPromotion>>, TError, UpdateOwnerPromotionMutationVariables, TContext>;
export {};
//# sourceMappingURL=api.d.ts.map