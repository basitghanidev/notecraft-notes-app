const { expect } = require('chai');
const sinon = require('sinon');
const db = require('../../src/config/database');
const activityRepository = require('../../src/repositories/activityRepository');
const userRepository = require('../../src/repositories/userRepository');
const noteRepository = require('../../src/repositories/noteRepository');

describe('Extended Repository Unit Tests', () => {
  afterEach(() => {
    sinon.restore();
  });

  describe('activityRepository', () => {
    it('record inserts audit entry into activity_logs', async () => {
      const stub = sinon.stub(db, 'query').resolves([{ insertId: 1 }]);

      await activityRepository.record({
        userId: 'u1',
        action: 'NOTE_CREATED',
        entityType: 'note',
        entityId: 'n1',
        metadata: { title: 'Test' },
        ipAddress: '127.0.0.1',
      });

      expect(stub.calledOnce).to.be.true;
      expect(stub.firstCall.args[1][1]).to.equal('NOTE_CREATED');
    });

    it('record swallows DB failures gracefully without throwing', async () => {
      sinon.stub(db, 'query').rejects(new Error('DB temporarily down'));

      await activityRepository.record({
        userId: 'u1',
        action: 'USER_LOGGED_IN',
        entityType: 'user',
      });
    });

    it('findRecentByUser clamps limit and returns rows', async () => {
      const mockRows = [{ id: 1, action: 'USER_LOGGED_IN' }];
      const stub = sinon.stub(db, 'query').resolves([mockRows]);

      const rows = await activityRepository.findRecentByUser('u1', 500);

      expect(stub.firstCall.args[1]).to.deep.equal(['u1', 100]);
      expect(rows).to.deep.equal(mockRows);
    });
  });

  describe('userRepository.updateProfile', () => {
    it('updates name and avatarColor and returns refreshed user', async () => {
      const updatedUser = { id: 'u1', name: 'New Name', avatar_color: '#10b981' };
      const stub = sinon.stub(db, 'query');
      stub.onFirstCall().resolves([{ affectedRows: 1 }]);
      stub.onSecondCall().resolves([[updatedUser]]);

      const result = await userRepository.updateProfile('u1', {
        name: 'New Name',
        avatarColor: '#10b981',
      });

      expect(stub.calledTwice).to.be.true;
      expect(result).to.deep.equal(updatedUser);
    });

    it('skips UPDATE when no profile fields are provided', async () => {
      const existing = { id: 'u1', name: 'Existing' };
      const stub = sinon.stub(db, 'query').resolves([[existing]]);

      const result = await userRepository.updateProfile('u1', {});

      expect(stub.calledOnce).to.be.true;
      expect(result).to.deep.equal(existing);
    });
  });

  describe('noteRepository CRUD', () => {
    it('create inserts note and returns mapped note', async () => {
      const createdRow = {
        id: 'n1',
        user_id: 'u1',
        title: 'Created',
        content: '<p>Body</p>',
        plain_text: 'Body',
        category: 'General',
        tags: ['a'],
        color: '#ffffff',
        status: 'active',
        is_pinned: 0,
      };
      const stub = sinon.stub(db, 'query');
      stub.onFirstCall().resolves([{ affectedRows: 1 }]);
      stub.onSecondCall().resolves([[createdRow]]);

      const note = await noteRepository.create({
        id: 'n1',
        userId: 'u1',
        title: 'Created',
        content: '<p>Body</p>',
        plainText: 'Body',
        tags: ['a'],
      });

      expect(note.id).to.equal('n1');
      expect(note.isPinned).to.be.false;
    });

    it('update returns null when no matching note row was affected', async () => {
      sinon.stub(db, 'query').resolves([{ affectedRows: 0 }]);

      const result = await noteRepository.update('missing', 'u1', {
        title: 'Updated',
        tags: ['x'],
        isPinned: true,
      });

      expect(result).to.be.null;
    });

    it('update returns refreshed note when row exists', async () => {
      const refreshed = {
        id: 'n1',
        user_id: 'u1',
        title: 'Updated',
        content: '<p>Body</p>',
        plain_text: 'Body',
        category: 'Work',
        tags: '["x"]',
        color: '#ffffff',
        status: 'completed',
        is_pinned: 1,
      };
      const stub = sinon.stub(db, 'query');
      stub.onFirstCall().resolves([{ affectedRows: 1 }]);
      stub.onSecondCall().resolves([[refreshed]]);

      const result = await noteRepository.update('n1', 'u1', {
        title: 'Updated',
        status: 'completed',
        isPinned: true,
      });

      expect(result.status).to.equal('completed');
      expect(result.isPinned).to.be.true;
    });
  });
});
