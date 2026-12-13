// The text form of a uuid in PostgreSQL (`uuid::text`): lowercase, with
// hyphens. Only a value in this form can be equal to the text of a wallet id.
const UUID_TEXT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The SQL condition that finds a wallet by its id or by its name.
 *
 * The id column is compared without a cast. A cast (`id::text = ...`) stops
 * PostgreSQL from using the primary key index, so it reads the whole wallet
 * table for each request. A value that is not in the text form of a uuid can
 * be only a name, so the condition then compares only the name.
 *
 * The condition reads the value from the named binding `:wallet_id_or_name`.
 *
 * @param table the name or the alias of the wallet table in the query
 * @param walletIdOrName the value of the request
 */
export default function walletIdOrNameCondition(
  table: string,
  walletIdOrName: string,
): string {
  // The table is a name of the code, not a value of a request; the value is a binding.
  if (UUID_TEXT.test(walletIdOrName)) {
    // eslint-disable-next-line no-restricted-syntax -- the table is a name of the code
    return `(${table}.id = CAST(:wallet_id_or_name AS uuid) OR ${table}.name = :wallet_id_or_name)`;
  }
  // eslint-disable-next-line no-restricted-syntax -- the table is a name of the code
  return `${table}.name = :wallet_id_or_name`;
}
