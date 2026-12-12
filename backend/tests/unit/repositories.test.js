const { expect } = require('chai');
const sinon = require('sinon');
const db = require('../../src/config/database');
const userRepository = require('../../src/repositories/userRepository');
const noteRepository = require('../../src/repositories/noteRepository');

describe('Data Access Layer (Repositories)', () => {
  afterEach(() => {
    sinon.restore();
  });

  describe('userRepository', () => {
    it('findByEmail returns user row when found', async () => {
      const mockUser = { id: 'u1', name: 'Alice', email: 'alice@example.com', password_hash: 'hash' };
      const stub = sinon.stub(db, 'query').resolves([[mockUser]]);

      const user = await userRepository.findByEmail('alice@example.com');

      expect(stub.calledOnce).to.be.true;
      expect(stub.firstCall.args[1]).to.deep.equal(['alice@example.com']);
      expect(user).to.deep.equal(mockUser);
    });

    it('findById returns null when user does not exist', async () => {
      sinon.stub(db, 'query').resolves([[]]);
      const user = await userRepository.findById('missing');
      expect(user).to.be.null;
    });

    it('create inserts user and returns sanitized record', async () => {
      const createdRow = { id: 'u1', name: 'Alice', email: 'alice@example.com', avatar_color: '#4f46e5' };
      const stub = sinon.stub(db, 'query');
      stub.onFirstCall().resolves([{ affectedRows: 1 }]);
      stub.onSecondCall().resolves([[createdRow]]);

      const result = await userRepository.create({
        id: 'u1',
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash: 'hashed',
      });

      expect(stub.calledTwice).to.be.true;
      expect(result).to.deep.equal(createdRow);
    });

    it('getUserStats normalizes numeric counts', async () => {
      sinon.stub(db, 'query').resolves([[{ totalNotes: '5', pinnedNotes: '2', completedNotes: '1' }]]);
      const stats = await userRepository.getUserStats('u1');
      expect(stats).to.deep.equal({ totalNotes: 5, pinnedNotes: 2, completedNotes: 1 });
    });
  });

  describe('noteRepository', () => {
    it('mapNoteRow parses JSON tags and converts is_pinned to boolean', () => {
      const mapped = noteRepository.mapNoteRow({
        id: 'n1',
        user_id: 'u1',
        title: 'Meeting',
        content: '<p>Hello</p>',
        plain_text: 'Hello',
        category: 'Work',
        tags: '["sprint","planning"]',
        color: '#ffffff',
        status: 'active',
        is_pinned: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      });

      expect(mapped.tags).to.deep.equal(['sprint', 'planning']);
      expect(mapped.isPinned).to.be.true;
      expect(mapped.userId).to.equal('u1');
    });

    it('findAllByUser applies search, category, status, and pinned filters', async () => {
      const stub = sinon.stub(db, 'query').resolves([[]]);

      await noteRepository.findAllByUser('u1', {
        search: 'roadmap',
        category: 'Work',
        status: 'active',
        pinned: 'true',
        sortBy: 'title',
        sortOrder: 'ASC',
      });

      const [sql, params] = stub.firstCall.args;
      expect(sql).to.include('title LIKE ?');
      expect(sql).to.include('category = ?');
      expect(sql).to.include('status = ?');
      expect(sql).to.include('is_pinned = 1');
      expect(sql).to.include('ORDER BY is_pinned DESC, title ASC');
      expect(params).to.deep.equal(['u1', '%roadmap%', '%roadmap%', '%roadmap%', 'Work', 'active']);
    });

    it('remove returns true when row deleted and false otherwise', async () => {
      const stub = sinon.stub(db, 'query');
      stub.onFirstCall().resolves([{ affectedRows: 1 }]);
      stub.onSecondCall().resolves([{ affectedRows: 0 }]);

      expect(await noteRepository.remove('n1', 'u1')).to.be.true;
      expect(await noteRepository.remove('n2', 'u1')).to.be.false;
    });
  });
});
