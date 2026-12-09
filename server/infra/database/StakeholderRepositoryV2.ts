import Stakeholder from 'interfaces/Stakeholder';
import HttpError from 'utils/HttpError';
import BaseRepository from './BaseRepository';
import { STAKEHOLDER_COLUMNS } from './publicColumns';
import Session from './Session';

export default class StakeholderRepositoryV2 extends BaseRepository<Stakeholder> {
  constructor(session: Session) {
    super('stakeholder.stakeholder', session);
    this.columns = STAKEHOLDER_COLUMNS;
  }

  async getById(id: string | number) {
    const object = await this.session
      .getDB()
      .select(...STAKEHOLDER_COLUMNS)
      .from(this.tableName)
      .where('id', id)
      .first();

    if (!object) {
      throw new HttpError(404, `Can not find ${this.tableName} by id:${id}!`);
    }
    return object;
  }
}
