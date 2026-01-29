from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os

app = Flask(__name__, static_folder='dist')
CORS(app) # Enable CORS for development flexibility

DATA_FILE = 'quest_registry.json'

def load_data():
    if not os.path.exists(DATA_FILE):
        return {
            "users": [], 
            "keys": [{"id": "init", "code": "GODMODE", "maxUses": 9999, "currentUses": 0, "createdAt": "2024-01-01", "isActive": True}]
        }
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except:
        return {"users": [], "keys": []}

def save_data(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=4)

# API Routes
@app.route('/api/auth/login', methods=['POST'])
def login():
    data = load_data()
    req = request.json
    user = next((u for u in data['users'] if u['email'] == req['email']), None)
    if user and user['passwordHash'] == req['passwordHash']:
        return jsonify({"success": True, "user": user})
    return jsonify({"success": False, "message": "Access Denied."}), 401

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = load_data()
    req = request.json
    key_code = req.get('keyCode')
    
    # Check for Admin Override Key or Standard Key
    key = next((k for k in data['keys'] if k['code'] == key_code and k['isActive']), None)
    is_admin_key = (key_code == 'GODMODE')
    
    if not key and not is_admin_key:
        return jsonify({"success": False, "message": "Invalid Deployment Key."}), 403
    
    if any(u['email'] == req['user']['email'] for u in data['users']):
        return jsonify({"success": False, "message": "Email registered."}), 400
    
    # Consume key use if not Godmode
    if key and not is_admin_key:
        key['currentUses'] += 1
        if key['currentUses'] >= key['maxUses']:
            key['isActive'] = False
            
    data['users'].append(req['user'])
    save_data(data)
    return jsonify({"success": True, "user": req['user']})

@app.route('/api/user/sync', methods=['POST'])
def sync():
    data = load_data()
    updated_user = request.json
    for i, user in enumerate(data['users']):
        if user['id'] == updated_user['id']:
            data['users'][i] = updated_user
            save_data(data)
            return jsonify({"success": True})
    return jsonify({"success": False, "message": "Sync fail."}), 404

@app.route('/api/admin/users', methods=['GET'])
def get_users():
    return jsonify(load_data()['users'])

@app.route('/api/admin/keys', methods=['GET', 'POST', 'DELETE'])
def manage_keys():
    data = load_data()
    if request.method == 'GET':
        return jsonify(data['keys'])
    elif request.method == 'POST':
        data['keys'].append(request.json)
        save_data(data)
        return jsonify({"success": True})
    elif request.method == 'DELETE':
        kid = request.args.get('id')
        data['keys'] = [k for k in data['keys'] if k['id'] != kid]
        save_data(data)
        return jsonify({"success": True})

@app.route('/api/admin/users/<uid>', methods=['DELETE'])
def del_user(uid):
    data = load_data()
    data['users'] = [u for u in data['users'] if u['id'] != uid]
    save_data(data)
    return jsonify({"success": True})

# Static File Serving (for production build)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if path != "" and os.path.exists(app.static_folder + '/' + path):
        return send_from_directory(app.static_folder, path)
    else:
        # SPA Fallback
        if os.path.exists(app.static_folder + '/index.html'):
            return send_from_directory(app.static_folder, 'index.html')
        else:
            return "QuestAI Backend Online. Frontend not built. Run 'npm run dev' for development.", 200

if __name__ == '__main__':
    # Listen on all interfaces
    app.run(host='0.0.0.0', port=5000, debug=True)
