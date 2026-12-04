/**
 * Access Control Types
 *
 * Chain-agnostic types for access control capabilities, ownership, roles, and history.
 * These types are used across adapters to provide a consistent interface for access control operations.
 */

import type { ExecutionConfig } from '../execution';
import type { TransactionStatusUpdate, TxStatus } from '../transactions/status';

/**
 * Capabilities of an access control contract
 */
export interface AccessControlCapabilities {
  /** Whether the contract implements Ownable */
  hasOwnable: boolean;
  /** Whether the contract supports two-step transfer with expiration (e.g. Stellar Ownable) */
  hasTwoStepOwnable: boolean;
  /** Whether the contract implements AccessControl */
  hasAccessControl: boolean;
  /**
   * Whether the contract supports two-step admin transfer with expiration (e.g. Stellar AccessControl).
   * Mutually exclusive with `hasOneStepAdminTransfer`.
   */
  hasTwoStepAdmin: boolean;
  /** Whether roles can be enumerated directly (vs requiring event reconstruction) */
  hasEnumerableRoles: boolean;
  /** Whether historical data is available (via indexer or similar) */
  supportsHistory: boolean;
  /** Whether the contract has been verified against OpenZeppelin interfaces */
  verifiedAgainstOZInterfaces: boolean;
  /** Optional notes about capabilities or limitations */
  notes?: string[];

  // === Chain-agnostic operation capability flags (default false when omitted) ===

  /** Contract supports renouncing ownership (e.g., EVM Ownable.renounceOwnership) */
  hasRenounceOwnership?: boolean;

  /** Contract supports self-revocation of roles (e.g., EVM AccessControl.renounceRole) */
  hasRenounceRole?: boolean;

  /** Contract supports canceling pending admin transfers (e.g., EVM AccessControlDefaultAdminRules) */
  hasCancelAdminTransfer?: boolean;

  /** Contract supports changing/rolling back admin transfer delay (e.g., EVM AccessControlDefaultAdminRules) */
  hasAdminDelayManagement?: boolean;

  // === Single-admin contracts (default false when omitted) ===

  /**
   * Contract is governed by a single admin address, readable with `getAdminInfo`,
   * without Ownable or role-based access control (e.g., Stellar Asset Contract).
   *
   * Support gate: a consumer can treat the contract as supported when `hasAccessControl`,
   * `hasOwnable` or `hasSingleAdmin` is true, or `labels.contractType` is set.
   *
   * Present only when true: adapters omit it otherwise, so stored or serialized capabilities
   * of existing contracts gain no new key. Exception: a contract with no admin by design (e.g., the native XLM
   * Stellar Asset Contract) may report it as `false`.
   */
  hasSingleAdmin?: boolean;

  /**
   * `transferAdminRole` replaces the admin immediately: there is no acceptance step
   * and no expiration (e.g., Stellar Asset Contract `set_admin`).
   *
   * Mutually exclusive with `hasTwoStepAdmin`: an adapter must not set both, and must not
   * set this flag when `getExpirationMetadata(…, 'admin')` reports mode `'required'`.
   * Consumers should treat either combination as inconsistent and offer no admin transfer.
   *
   * Present only when true: adapters omit it otherwise, so stored or serialized capabilities
   * of existing contracts gain no new key. Exception: a contract with no admin by design (e.g., the native XLM
   * Stellar Asset Contract) may report it as `false`.
   */
  hasOneStepAdminTransfer?: boolean;

  /**
   * Display text supplied by the adapter for contract kinds the UI has no built-in copy for.
   * Omitted when the UI's generic wording applies.
   */
  labels?: AccessControlLabels;
}

/**
 * Adapter-supplied display text for an access control contract.
 *
 * Lets the UI present a chain-specific contract kind without chain-specific code.
 * Values are plain text and shown as given; the UI does not translate or reformat them.
 *
 * @example Stellar Asset Contract
 * ```typescript
 * {
 *   contractType: 'Stellar Asset Contract',
 *   features: ['One-Step Admin Transfer'],
 *   adminName: 'Asset Admin',
 *   adminDescription: 'Can mint, clawback, set authorization and replace the admin.',
 * }
 * ```
 */
export interface AccessControlLabels {
  /**
   * Name of the contract kind (e.g., "Stellar Asset Contract").
   *
   * Set only for contract kinds the adapter supports: consumers may read its presence as a
   * support signal, so adapters must leave it unset for contracts they do not recognize.
   *
   * Support gate: a consumer can treat the contract as supported when `hasAccessControl`,
   * `hasOwnable` or `hasSingleAdmin` is true, or `contractType` is set.
   */
  contractType?: string;
  /** Short feature badges to show next to the contract type (e.g., "One-Step Admin Transfer") */
  features?: string[];
  /** Display name for the admin (e.g., "Asset Admin"); the UI falls back to its generic "Admin" label */
  adminName?: string;
  /** One-sentence description of what the admin can do */
  adminDescription?: string;
}

/**
 * Ownership state enumeration for two-step Ownable contracts
 *
 * - 'owned': Contract has an active owner with no pending transfer
 * - 'pending': Ownership transfer initiated, awaiting acceptance
 * - 'expired': Previous transfer attempt expired without completion
 * - 'renounced': Contract has no owner (ownership was renounced)
 */
export type OwnershipState = 'owned' | 'pending' | 'expired' | 'renounced';

/**
 * Pending ownership transfer details for two-step Ownable contracts
 *
 * Contains information about an initiated but not yet accepted ownership transfer.
 */
export interface PendingOwnershipTransfer {
  /** Address designated to receive ownership */
  pendingOwner: string;
  /**
   * Block/ledger number by which transfer must be accepted.
   * Required for chains with expiration (e.g., Stellar).
   * Omitted for chains without expiration (e.g., EVM Ownable2Step).
   */
  expirationBlock?: number;
  /** ISO8601 timestamp of transfer initiation (from indexer) */
  initiatedAt?: string;
  /** Transaction ID of the initiation (from indexer) */
  initiatedTxId?: string;
  /** Block/ledger number at which transfer was initiated (from indexer) */
  initiatedBlock?: number;
}

/**
 * Ownership information
 *
 * Extended to support two-step Ownable contracts with pending transfer state.
 *
 * @example Owned state (basic)
 * ```typescript
 * { owner: '0xABC...123', state: 'owned' }
 * ```
 *
 * @example Pending state
 * ```typescript
 * {
 *   owner: '0xABC...123',
 *   state: 'pending',
 *   pendingTransfer: {
 *     pendingOwner: '0xDEF...456',
 *     expirationBlock: 12345678,
 *     initiatedAt: '2025-12-10T10:30:00Z',
 *   }
 * }
 * ```
 *
 * @example Renounced state
 * ```typescript
 * { owner: null, state: 'renounced' }
 * ```
 */
export interface OwnershipInfo {
  /** The current owner address, or null if no owner */
  owner: string | null;
  /** Current ownership state (optional for backward compatibility) */
  state?: OwnershipState;
  /** Pending transfer details (present when state is 'pending') */
  pendingTransfer?: PendingOwnershipTransfer;
}

/**
 * Admin state enumeration for two-step AccessControl admin transfer
 *
 * - 'active': Contract has an active admin with no pending transfer
 * - 'pending': Admin transfer initiated, awaiting acceptance
 * - 'expired': Previous transfer attempt expired without completion
 * - 'renounced': Contract has no admin (admin role was renounced)
 */
export type AdminState = 'active' | 'pending' | 'expired' | 'renounced';

/**
 * Kind of address holding the admin role
 *
 * - 'account': Controlled by a key pair, so a connected wallet can act as the admin
 * - 'contract': A smart contract (e.g., a multisig or governor); a wallet cannot sign as it directly
 */
export type AdminAddressKind = 'account' | 'contract';

/**
 * Pending admin transfer details for two-step AccessControl contracts
 *
 * Contains information about an initiated but not yet accepted admin transfer.
 */
export interface PendingAdminTransfer {
  /** Address designated to receive admin role */
  pendingAdmin: string;
  /**
   * Block/ledger number by which transfer must be accepted.
   * Required for chains with expiration (e.g., Stellar).
   * Omitted for chains without expiration (e.g., EVM Ownable2Step).
   * For EVM AccessControlDefaultAdminRules, stores the accept schedule
   * (UNIX timestamp in seconds) from `pendingDefaultAdmin()`.
   */
  expirationBlock?: number;
  /** ISO8601 timestamp of transfer initiation (from indexer) */
  initiatedAt?: string;
  /** Transaction ID of the initiation (from indexer) */
  initiatedTxId?: string;
  /** Block/ledger number at which transfer was initiated (from indexer) */
  initiatedBlock?: number;
}

/**
 * Admin information for AccessControl and single-admin contracts
 *
 * Extended to support two-step admin transfer with pending transfer state, and contracts
 * governed by a single admin address (e.g., Stellar Asset Contract).
 *
 * @example Active state (basic)
 * ```typescript
 * { admin: 'GABC...123', state: 'active' }
 * ```
 *
 * @example Pending state
 * ```typescript
 * {
 *   admin: 'GABC...123',
 *   state: 'pending',
 *   pendingTransfer: {
 *     pendingAdmin: 'GDEF...456',
 *     expirationBlock: 12345678,
 *     initiatedAt: '2025-12-10T10:30:00Z',
 *   }
 * }
 * ```
 *
 * @example Renounced state
 * ```typescript
 * { admin: null, state: 'renounced' }
 * ```
 *
 * @example No admin by design (e.g., the native XLM Stellar Asset Contract)
 * ```typescript
 * { admin: null }
 * ```
 */
export interface AdminInfo {
  /** The current admin address, or null if no admin */
  admin: string | null;
  /**
   * Current admin state (optional for backward compatibility).
   * Omitted when the contract has no admin by design, as opposed to a renounced admin.
   */
  state?: AdminState;
  /** Pending transfer details (present when state is 'pending') */
  pendingTransfer?: PendingAdminTransfer;

  /**
   * Whether the admin is an account or a contract.
   * Omitted when the adapter cannot tell, or when there is no admin.
   *
   * When omitted, consumers should not guess the kind from the address format
   * and should show only generic text about the admin.
   */
  adminAddressKind?: AdminAddressKind;

  /**
   * Admin transfer delay information (populated by EVM adapter from on-chain defaultAdminDelay).
   * Omitted by adapters that don't support delay management (e.g., Stellar).
   */
  delayInfo?: AdminDelayInfo;
}

/**
 * Admin transfer delay information for AccessControlDefaultAdminRules contracts.
 *
 * Provides current delay value and any pending delay change.
 * Populated by the EVM adapter from on-chain `defaultAdminDelay()` and
 * `pendingDefaultAdminDelay()` reads.
 */
export interface AdminDelayInfo {
  /** Current admin transfer delay in seconds */
  currentDelay: number;
  /** Pending delay change, if any */
  pendingDelay?: {
    /** New delay value in seconds */
    newDelay: number;
    /** When the new delay takes effect (UNIX timestamp in seconds) */
    effectAt: number;
  };
}

/**
 * Chain-agnostic expiration metadata provided by the adapter.
 * Tells the UI whether expiration is needed, its format, and display labels.
 *
 * Used by transfer dialogs to conditionally show/hide expiration input
 * and by pending transfer displays to show adapter-driven labels.
 */
export interface ExpirationMetadata {
  /**
   * Whether the UI needs to show expiration for this transfer type.
   * - 'required': User must provide expiration (e.g., Stellar ledger number)
   * - 'none': No expiration concept (e.g., EVM Ownable2Step)
   * - 'contract-managed': Expiration is managed by the contract, displayed for info only
   *   (e.g., EVM AccessControlDefaultAdminRules accept schedule)
   */
  mode: 'required' | 'none' | 'contract-managed';

  /** Display label for the expiration field (e.g., "Expiration Ledger", "Accept Schedule") */
  label?: string;

  /** Unit description (e.g., "ledger number", "UNIX timestamp") */
  unit?: string;

  /** Current value for 'contract-managed' mode (e.g., the accept schedule timestamp) */
  currentValue?: number;
}

/**
 * Role identifier
 */
export interface RoleIdentifier {
  /** Stable identifier for the role (e.g., name, bytes, symbol rendered to string) */
  id: string;
  /** Optional human-friendly label for the role */
  label?: string;
}

/**
 * Role assignment with members
 */
export interface RoleAssignment {
  /** The role identifier */
  role: RoleIdentifier;
  /** Array of addresses/accounts that have this role */
  members: string[];
}

/**
 * Enriched role member with grant metadata
 * Used when historical data is available via indexer
 */
export interface EnrichedRoleMember {
  /** The member's address */
  address: string;
  /** ISO8601 timestamp of when the role was granted (undefined if indexer unavailable) */
  grantedAt?: string;
  /** Transaction ID of the grant operation */
  grantedTxId?: string;
  /** Block/ledger number of the grant operation */
  grantedLedger?: number;
}

/**
 * Enriched role assignment with detailed member information
 * Includes grant timestamps when indexer data is available
 */
export interface EnrichedRoleAssignment {
  /** The role identifier */
  role: RoleIdentifier;
  /** Array of enriched member information */
  members: EnrichedRoleMember[];
}

/**
 * Snapshot of access control state at a point in time
 */
export interface AccessSnapshot {
  /** Array of role assignments */
  roles: RoleAssignment[];
  /** Optional ownership information */
  ownership?: OwnershipInfo;
  /** Optional admin information (e.g., for single-admin or two-step admin contracts) */
  admin?: AdminInfo;
}

/**
 * Change type for history events
 *
 * - GRANTED: Role was granted to an account
 * - REVOKED: Role was revoked from an account
 * - ROLE_ADMIN_CHANGED: Role's admin role was changed
 * - OWNERSHIP_TRANSFER_STARTED: Two-step ownership transfer initiated
 * - OWNERSHIP_TRANSFER_COMPLETED: Two-step ownership transfer accepted
 * - OWNERSHIP_RENOUNCED: Ownership was renounced (owner set to null/zero)
 * - ADMIN_TRANSFER_INITIATED: Two-step admin transfer initiated
 * - ADMIN_TRANSFER_COMPLETED: Two-step admin transfer accepted
 * - ADMIN_RENOUNCED: Admin role was renounced
 * - ADMIN_TRANSFER_CANCELED: Pending admin transfer was canceled (EVM AccessControlDefaultAdminRules)
 * - ADMIN_DELAY_CHANGE_SCHEDULED: Admin transfer delay change was scheduled (EVM AccessControlDefaultAdminRules)
 * - ADMIN_DELAY_CHANGE_CANCELED: Pending admin delay change was canceled (EVM AccessControlDefaultAdminRules)
 * - UNKNOWN: Unrecognized event type from indexer (indicates schema mismatch)
 */
export type HistoryChangeType =
  | 'GRANTED'
  | 'REVOKED'
  | 'ROLE_ADMIN_CHANGED'
  | 'OWNERSHIP_TRANSFER_STARTED'
  | 'OWNERSHIP_TRANSFER_COMPLETED'
  | 'OWNERSHIP_RENOUNCED'
  | 'ADMIN_TRANSFER_INITIATED'
  | 'ADMIN_TRANSFER_COMPLETED'
  | 'ADMIN_TRANSFER_CANCELED'
  | 'ADMIN_RENOUNCED'
  | 'ADMIN_DELAY_CHANGE_SCHEDULED'
  | 'ADMIN_DELAY_CHANGE_CANCELED'
  | 'UNKNOWN';

/**
 * History entry for role changes (adapter-specific, when history is supported)
 */
export interface HistoryEntry {
  /** The role that was changed */
  role: RoleIdentifier;
  /** The account that was granted or revoked */
  account: string;
  /** Type of change */
  changeType: HistoryChangeType;
  /** Transaction identifier */
  txId: string;
  /** Optional timestamp (ISO8601 format) */
  timestamp?: string;
  /** Optional ledger/sequence number */
  ledger?: number;
}

/**
 * Pagination info for cursor-based pagination
 */
export interface PageInfo {
  /** Whether there are more items after the current page */
  hasNextPage: boolean;
  /** Cursor to use for fetching the next page */
  endCursor?: string;
}

/**
 * Paginated result for history queries
 */
export interface PaginatedHistoryResult {
  /** Array of history entries */
  items: HistoryEntry[];
  /** Pagination information */
  pageInfo: PageInfo;
}

/**
 * Options for querying history with pagination
 */
export interface HistoryQueryOptions {
  /** Filter by role identifier */
  roleId?: string;
  /** Filter by account address */
  account?: string;
  /** Filter by change type (grant, revoke, or ownership transfer) */
  changeType?: HistoryChangeType;
  /** Filter by transaction ID (exact match) */
  txId?: string;
  /** Filter by timestamp - return events on or after this time (format: 'YYYY-MM-DDTHH:mm:ss', no timezone) */
  timestampFrom?: string;
  /** Filter by timestamp - return events on or before this time (format: 'YYYY-MM-DDTHH:mm:ss', no timezone) */
  timestampTo?: string;
  /** Filter by ledger/block number (exact match) */
  ledger?: number;
  /** Maximum number of items to return (page size) */
  limit?: number;
  /** Cursor for fetching the next page */
  cursor?: string;
}

/**
 * Result of an operation (grant, revoke, transfer)
 */
export interface OperationResult {
  /** Transaction/operation identifier */
  id: string;
}

/**
 * Service interface for access control operations
 */
export interface AccessControlService {
  /**
   * Get the capabilities of the contract
   * @param contractAddress The contract address to check
   * @returns Promise resolving to capabilities
   */
  getCapabilities(contractAddress: string): Promise<AccessControlCapabilities>;

  /**
   * Get the current owner of the contract
   * @param contractAddress The contract address
   * @returns Promise resolving to ownership information
   */
  getOwnership(contractAddress: string): Promise<OwnershipInfo>;

  /**
   * Get current role assignments
   * @param contractAddress The contract address
   * @returns Promise resolving to array of role assignments
   */
  getCurrentRoles(contractAddress: string): Promise<RoleAssignment[]>;

  /**
   * Get current role assignments with enriched member information
   *
   * Returns role assignments with metadata about when each member was granted
   * the role. If the indexer is unavailable, gracefully degrades to returning
   * members without timestamp information.
   *
   * @param contractAddress The contract address
   * @returns Promise resolving to array of enriched role assignments
   */
  getCurrentRolesEnriched(contractAddress: string): Promise<EnrichedRoleAssignment[]>;

  /**
   * Grant a role to an account
   * @param contractAddress The contract address
   * @param roleId The role identifier
   * @param account The account to grant the role to
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  grantRole(
    contractAddress: string,
    roleId: string,
    account: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Revoke a role from an account
   * @param contractAddress The contract address
   * @param roleId The role identifier
   * @param account The account to revoke the role from
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  revokeRole(
    contractAddress: string,
    roleId: string,
    account: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Transfer ownership of the contract
   *
   * For two-step Ownable contracts (e.g., Stellar), the expirationBlock parameter
   * specifies when the pending transfer expires. The pending owner must call
   * acceptOwnership() before this block/ledger to complete the transfer.
   *
   * @param contractAddress The contract address
   * @param newOwner The new owner address
   * @param expirationBlock For two-step transfers: the block/ledger number by which the transfer
   *   must be accepted. Required for chains with two-step Ownable (e.g., Stellar).
   *   Optional for EVM (no expiration mechanism).
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  transferOwnership(
    contractAddress: string,
    newOwner: string,
    expirationBlock: number | undefined,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Accept a pending ownership transfer (two-step transfer)
   *
   * Must be called by the pending owner (the address specified in transferOwnership)
   * before the expiration block/ledger. Only applicable for contracts that support
   * two-step ownership transfer (check `hasTwoStepOwnable` capability).
   *
   * The on-chain contract validates:
   * 1. Caller is the pending owner
   * 2. Transfer has not expired
   *
   * @param contractAddress The contract address
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result with transaction ID
   */
  acceptOwnership?(
    contractAddress: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Get the current admin and admin transfer state of an AccessControl or single-admin contract
   *
   * Retrieves the current admin and checks for pending two-step admin transfers.
   * Only applicable for contracts that support two-step admin transfer or have a
   * single admin (check the `hasTwoStepAdmin` or `hasSingleAdmin` capability). May also be
   * called when `labels.contractType` is set, since a contract with no admin by design
   * may report `hasSingleAdmin` as `false`.
   *
   * For a contract with no admin by design (e.g., the native XLM Stellar Asset Contract),
   * resolves to `{ admin: null }` with no `state` and does not throw.
   *
   * @param contractAddress The contract address
   * @returns Promise resolving to admin information; `state` is omitted when the contract
   *   has no admin by design
   */
  getAdminInfo?(contractAddress: string): Promise<AdminInfo>;

  /**
   * Initiate an admin role transfer
   *
   * For two-step AccessControl contracts, this initiates a transfer that must be
   * accepted by the pending admin before the expiration ledger. When
   * `hasOneStepAdminTransfer` is true, the new admin takes over as soon as the
   * transaction lands. Only applicable for contracts that support admin transfer
   * (check the `hasTwoStepAdmin` or `hasOneStepAdminTransfer` capability).
   *
   * @param contractAddress The contract address
   * @param newAdmin The new admin address
   * @param expirationBlock The block/ledger number by which the transfer must be accepted.
   *   Required for two-step transfer on chains with expiration (e.g., Stellar AccessControl).
   *   Optional for EVM (the contract's built-in delay determines the accept schedule).
   *   Ignored for one-step transfer (`hasOneStepAdminTransfer`): pass `undefined`.
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result with transaction ID
   */
  transferAdminRole?(
    contractAddress: string,
    newAdmin: string,
    expirationBlock: number | undefined,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Accept a pending admin transfer (two-step transfer)
   *
   * Must be called by the pending admin (the address specified in transferAdminRole)
   * before the expiration block/ledger. Only applicable for contracts that support
   * two-step admin transfer (check `hasTwoStepAdmin` capability).
   *
   * The on-chain contract validates:
   * 1. Caller is the pending admin
   * 2. Transfer has not expired
   *
   * @param contractAddress The contract address
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result with transaction ID
   */
  acceptAdminTransfer?(
    contractAddress: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  // === New optional methods for chain-agnostic operations ===

  /**
   * Renounce ownership of the contract. Irreversible.
   *
   * Only available when `hasRenounceOwnership` capability is true.
   * After execution, `owner()` returns the zero address and ownership state becomes 'renounced'.
   *
   * @param contractAddress The contract address
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  renounceOwnership?(
    contractAddress: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Renounce a role held by the connected account. Self-revocation only.
   *
   * Only available when `hasRenounceRole` capability is true.
   * The `account` parameter must match the connected wallet address (the contract
   * verifies caller === account on-chain to prevent accidental renouncement).
   *
   * @param contractAddress The contract address
   * @param roleId The role identifier to renounce
   * @param account The caller's address for confirmation (must match msg.sender on-chain)
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  renounceRole?(
    contractAddress: string,
    roleId: string,
    account: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Cancel a pending admin transfer.
   *
   * Only available when `hasCancelAdminTransfer` capability is true.
   * Must be called by the current default admin.
   *
   * @param contractAddress The contract address
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  cancelAdminTransfer?(
    contractAddress: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Change the admin transfer delay. The change is itself delayed.
   *
   * Only available when `hasAdminDelayManagement` capability is true.
   * Schedules a new delay value; the change takes effect after the current delay period.
   *
   * @param contractAddress The contract address
   * @param newDelay The new delay in seconds
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  changeAdminDelay?(
    contractAddress: string,
    newDelay: number,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Rollback a pending admin delay change.
   *
   * Only available when `hasAdminDelayManagement` capability is true.
   * Cancels a scheduled delay change, keeping the original delay in effect.
   *
   * @param contractAddress The contract address
   * @param executionConfig Execution configuration specifying method (eoa, relayer, etc.)
   * @param onStatusChange Optional callback for status updates
   * @param runtimeApiKey Optional session-only API key for methods like Relayer
   * @returns Promise resolving to operation result
   */
  rollbackAdminDelay?(
    contractAddress: string,
    executionConfig: ExecutionConfig,
    onStatusChange?: (status: TxStatus, details: TransactionStatusUpdate) => void,
    runtimeApiKey?: string
  ): Promise<OperationResult>;

  /**
   * Get expiration metadata for a transfer type.
   *
   * Returns adapter-driven expiration semantics telling the UI whether to show
   * an expiration input, what label to use, and whether expiration is managed
   * by the contract itself.
   *
   * @param contractAddress The contract address
   * @param transferType Whether this is an 'ownership' or 'admin' transfer
   * @returns Promise resolving to expiration metadata
   */
  getExpirationMetadata?(
    contractAddress: string,
    transferType: 'ownership' | 'admin'
  ): Promise<ExpirationMetadata>;

  /**
   * Export a snapshot of current access control state
   * @param contractAddress The contract address
   * @returns Promise resolving to access snapshot
   */
  exportSnapshot(contractAddress: string): Promise<AccessSnapshot>;

  /**
   * Get history of role changes (if supported)
   *
   * Supports cursor-based pagination. Use `pageInfo.endCursor` from the response
   * as the `cursor` option in subsequent calls to fetch more pages.
   *
   * @param contractAddress The contract address
   * @param options Optional filtering and pagination options
   * @returns Promise resolving to paginated history result, or empty result if not supported
   */
  getHistory(
    contractAddress: string,
    options?: HistoryQueryOptions
  ): Promise<PaginatedHistoryResult>;
}
