const { expect } = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const env = require('../../src/config/env');
const { authenticate } = require('../../src/middleware/authMiddleware');
const { notFoundHandler, errorHandler } = require('../../src/middleware/errorMiddleware');
const { BadRequestError, UnauthorizedError } = require('../../src/errors/AppError');

describe('Middleware Unit Tests', () => {
  afterEach(() => {
    sinon.restore();
  });

  describe('authMiddleware', () => {
    it('passes UnauthorizedError when Authorization header is missing', () => {
      const req = { headers: {}, originalUrl: '/api/notes' };
      const next = sinon.spy();

      authenticate(req, {}, next);

      expect(next.calledOnce).to.be.true;
      expect(next.firstCall.args[0]).to.be.instanceOf(UnauthorizedError);
    });

    it('populates req.user when JWT is valid', () => {
      const token = jwt.sign({ sub: 'u1', email: 'u1@test.com', name: 'Tester' }, env.jwt.secret);
      const req = { headers: { authorization: `Bearer ${token}` }, originalUrl: '/api/notes' };
      const next = sinon.spy();

      authenticate(req, {}, next);

      expect(next.calledOnceWithExactly()).to.be.true;
      expect(req.user).to.deep.equal({ id: 'u1', email: 'u1@test.com', name: 'Tester' });
    });
  });

  describe('errorMiddleware', () => {
    it('notFoundHandler forwards a 404 NotFoundError', () => {
      const req = { method: 'GET', originalUrl: '/api/unknown' };
      const next = sinon.spy();

      notFoundHandler(req, {}, next);

      expect(next.firstCall.args[0].statusCode).to.equal(404);
    });

    it('errorHandler returns structured JSON for operational errors', () => {
      const err = new BadRequestError('Invalid field');
      const req = { method: 'POST', originalUrl: '/api/notes', id: 'req-1' };
      const res = {
        status: sinon.stub().returnsThis(),
        json: sinon.spy(),
      };

      errorHandler(err, req, res, () => {});

      expect(res.status.calledOnceWithExactly(400)).to.be.true;
      expect(res.json.firstCall.args[0]).to.deep.equal({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid field',
        },
      });
    });

    it('errorHandler maps MySQL ER_DUP_ENTRY to 409 CONFLICT', () => {
      const err = { code: 'ER_DUP_ENTRY', message: 'Duplicate entry' };
      const req = { method: 'POST', originalUrl: '/api/auth/register', id: 'req-2' };
      const res = {
        status: sinon.stub().returnsThis(),
        json: sinon.spy(),
      };

      errorHandler(err, req, res, () => {});

      expect(res.status.calledOnceWithExactly(409)).to.be.true;
      expect(res.json.firstCall.args[0].error.code).to.equal('CONFLICT');
    });
  });
});
