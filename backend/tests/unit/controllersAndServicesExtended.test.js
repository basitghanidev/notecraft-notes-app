const { expect } = require('chai');
const sinon = require('sinon');
const authController = require('../../src/controllers/authController');
const noteController = require('../../src/controllers/noteController');
const authService = require('../../src/services/authService');
const noteService = require('../../src/services/noteService');
const userRepository = require('../../src/repositories/userRepository');
const activityRepository = require('../../src/repositories/activityRepository');
const noteRepository = require('../../src/repositories/noteRepository');
const socketServer = require('../../src/realtime/socketServer');
const { BadRequestError, NotFoundError } = require('../../src/errors/AppError');

describe('Controllers & Services Extended Unit Tests', () => {
  afterEach(() => {
    sinon.restore();
  });

  describe('authService profile and logout', () => {
    it('getProfile returns sanitized user, stats, and recent activity', async () => {
      sinon.stub(userRepository, 'findById').resolves({
        id: 'u1',
        name: 'Basit',
        email: 'basit@example.com',
        avatar_color: '#4f46e5',
      });
      sinon.stub(userRepository, 'getUserStats').resolves({ totalNotes: 2, pinnedNotes: 1, completedNotes: 0 });
      sinon.stub(activityRepository, 'findRecentByUser').resolves([{ id: 1, action: 'USER_LOGGED_IN' }]);

      const profile = await authService.getProfile('u1');
      expect(profile.user.name).to.equal('Basit');
      expect(profile.stats.totalNotes).to.equal(2);
      expect(profile.recentActivity).to.have.lengthOf(1);
    });

    it('getProfile throws NotFoundError for missing user', async () => {
      sinon.stub(userRepository, 'findById').resolves(null);
      let caught;
      try {
        await authService.getProfile('missing');
      } catch (err) {
        caught = err;
      }
      expect(caught).to.be.instanceOf(NotFoundError);
    });

    it('updateProfile validates name & color and records activity', async () => {
      sinon.stub(userRepository, 'updateProfile').resolves({
        id: 'u1',
        name: 'Basit Updated',
        email: 'basit@example.com',
        avatar_color: '#10b981',
      });
      sinon.stub(activityRepository, 'record').resolves();

      const updated = await authService.updateProfile('u1', {
        name: 'Basit Updated',
        avatarColor: '#10b981',
      });

      expect(updated.name).to.equal('Basit Updated');
      expect(updated.avatarColor).to.equal('#10b981');
    });

    it('updateProfile rejects invalid hex color', async () => {
      let caught;
      try {
        await authService.updateProfile('u1', { avatarColor: 'red' });
      } catch (err) {
        caught = err;
      }
      expect(caught).to.be.instanceOf(BadRequestError);
    });

    it('logout records USER_LOGGED_OUT activity', async () => {
      const recordStub = sinon.stub(activityRepository, 'record').resolves();
      await authService.logout('u1', '127.0.0.1');
      expect(recordStub.calledOnce).to.be.true;
      expect(recordStub.firstCall.args[0].action).to.equal('USER_LOGGED_OUT');
    });
  });

  describe('noteService read, update, delete', () => {
    it('listNotes delegates to repository', async () => {
      sinon.stub(noteRepository, 'findAllByUser').resolves([{ id: 'n1' }]);
      const notes = await noteService.listNotes('u1', { search: 'hi' });
      expect(notes).to.have.lengthOf(1);
    });

    it('getNoteById throws NotFoundError when note is missing', async () => {
      sinon.stub(noteRepository, 'findByIdAndUser').resolves(null);
      let caught;
      try {
        await noteService.getNoteById('u1', 'missing');
      } catch (err) {
        caught = err;
      }
      expect(caught).to.be.instanceOf(NotFoundError);
    });

    it('updateNote updates sanitized content and emits note:updated', async () => {
      sinon.stub(noteRepository, 'findByIdAndUser').resolves({ id: 'n1', userId: 'u1' });
      sinon.stub(noteRepository, 'update').resolves({ id: 'n1', title: 'New', status: 'completed' });
      sinon.stub(activityRepository, 'record').resolves();
      const emitStub = sinon.stub(socketServer, 'emitToUser');

      const result = await noteService.updateNote('u1', 'n1', {
        title: 'New',
        content: '<p>Updated</p>',
        category: 'Work',
        tags: ['done'],
        color: '#dbeafe',
        status: 'completed',
        isPinned: true,
      });

      expect(result.status).to.equal('completed');
      expect(emitStub.calledOnceWithExactly('u1', 'note:updated', result)).to.be.true;
    });

    it('deleteNote removes note and emits note:deleted', async () => {
      sinon.stub(noteRepository, 'remove').resolves(true);
      sinon.stub(activityRepository, 'record').resolves();
      const emitStub = sinon.stub(socketServer, 'emitToUser');

      await noteService.deleteNote('u1', 'n1');
      expect(emitStub.calledOnceWithExactly('u1', 'note:deleted', { id: 'n1' })).to.be.true;
    });
  });

  describe('Controller error forwarding to next(err)', () => {
    it('authController forwards service errors to next', async () => {
      const err = new BadRequestError('fail');
      sinon.stub(authService, 'register').rejects(err);
      sinon.stub(authService, 'login').rejects(err);
      sinon.stub(authService, 'logout').rejects(err);
      sinon.stub(authService, 'getProfile').rejects(err);
      sinon.stub(authService, 'updateProfile').rejects(err);

      const req = { body: {}, user: { id: 'u1' }, ip: '127.0.0.1' };
      const res = { status: sinon.stub().returnsThis(), json: sinon.spy() };
      const next = sinon.spy();

      await authController.register(req, res, next);
      await authController.login(req, res, next);
      await authController.logout(req, res, next);
      await authController.getMe(req, res, next);
      await authController.updateProfile(req, res, next);

      expect(next.callCount).to.equal(5);
    });

    it('noteController forwards service errors to next', async () => {
      const err = new NotFoundError('missing');
      sinon.stub(noteService, 'listNotes').rejects(err);
      sinon.stub(noteService, 'getNoteById').rejects(err);
      sinon.stub(noteService, 'createNote').rejects(err);
      sinon.stub(noteService, 'updateNote').rejects(err);
      sinon.stub(noteService, 'deleteNote').rejects(err);
      sinon.stub(noteService, 'exportNotes').rejects(err);
      sinon.stub(noteService, 'importNotes').rejects(err);

      const req = { body: {}, query: {}, params: { id: 'n1' }, user: { id: 'u1' }, ip: '127.0.0.1' };
      const res = { status: sinon.stub().returnsThis(), json: sinon.spy(), setHeader: sinon.spy(), send: sinon.spy() };
      const next = sinon.spy();

      await noteController.listNotes(req, res, next);
      await noteController.getNote(req, res, next);
      await noteController.createNote(req, res, next);
      await noteController.updateNote(req, res, next);
      await noteController.deleteNote(req, res, next);
      await noteController.exportNotes(req, res, next);
      await noteController.importNotes(req, res, next);

      expect(next.callCount).to.equal(7);
    });
  });
});
